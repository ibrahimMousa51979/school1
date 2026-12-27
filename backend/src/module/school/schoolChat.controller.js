import { userModel } from "../../../models/user/user.model.js";
import { schoolChatRoomModel } from "../../../models/school/schoolChatRoom.model.js";
import { schoolChatMessageModel } from "../../../models/school/schoolChatMessage.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import mongoose from "mongoose";
import { isSafeHttpUrl } from "../../utils/safeUrl.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
  if (error?.code === 11000) return res.status(409).json({ message: "A record with the same unique value already exists." });
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

export const listChatUsers = async (req, res) => {
  try {
    const me = req.user._id;
    const myRole = String(req.user.role || "").toLowerCase();
    const eligible = [];

    const staff = await userModel.find({
      _id: { $ne: me },
      role: { $in: ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "transport_manager", "bus_supervisor", "driver", "accountant", "accounting_manager", "receptionist", "security", "cleaner", "nurse"] },
    }).select("name email employeeId role phone jobTitle").sort({ name: 1 }).limit(500);
    staff.forEach((u) => eligible.push({ ...u.toObject(), label: u.name, subtitle: u.role }));

    if (myRole === "parent" || myRole === "guardian") {
      const guardian = await schoolGuardianModel.findOne({ user: me }).populate("students");
      const studentIds = guardian?.students?.map((s) => s._id) || [];
      if (studentIds.length) {
        const students = await schoolStudentModel.find({ _id: { $in: studentIds } }).populate("guardians");
        const otherParentIds = new Set();
        students.forEach((s) => {
          s.guardians?.forEach((g) => {
            if (g.user && String(g.user) !== String(me)) otherParentIds.add(String(g.user));
          });
        });
        if (otherParentIds.size) {
          const otherParents = await userModel.find({ _id: { $in: [...otherParentIds] } }).select("name email employeeId role phone jobTitle").sort({ name: 1 });
          otherParents.forEach((u) => eligible.push({ ...u.toObject(), label: u.name, subtitle: u.role }));
        }
      }
    } else if (myRole === "student") {
      const student = await schoolStudentModel.findOne({ _id: req.user.studentId }).populate("guardians");
      if (student) {
        student.guardians?.forEach((g) => {
          if (g.user) eligible.push({ ...g.user.toObject ? g.user.toObject() : g.user, label: g.fullName, subtitle: "guardian" });
        });
      }
    } else {
      const assignedClasses = await schoolClassModel.find({
        $or: [{ classTeacher: me }, { supervisor: me }, { floorSupervisor: me }],
      }).distinct("_id");
      const studentsInClasses = await schoolStudentModel.find({ classroom: { $in: assignedClasses }, status: "active" }).populate("guardians");
      const guardianUserIds = new Set();
      studentsInClasses.forEach((s) => {
        s.guardians?.forEach((g) => {
          if (g.user) guardianUserIds.add(String(g.user));
        });
      });
      if (guardianUserIds.size) {
        const parents = await userModel.find({ _id: { $in: [...guardianUserIds] } }).select("name email employeeId role phone jobTitle").sort({ name: 1 });
        parents.forEach((u) => eligible.push({ ...u.toObject(), label: u.name, subtitle: u.role }));
      }
    }

    const seen = new Set();
    const unique = eligible.filter((u) => {
      if (seen.has(String(u._id))) return false;
      seen.add(String(u._id));
      return true;
    });

    return res.json({ users: unique });
  } catch (error) {
    return handleError(res, error, "Unable to load chat users.");
  }
};

export const listChatRooms = async (req, res) => {
  try {
    const rooms = await schoolChatRoomModel.find({
      members: req.user._id,
      isActive: true,
    }).populate("members", "name email employeeId role phone jobTitle")
      .populate("createdBy", "name email employeeId role")
      .populate("classroom", "name section academicYear")
      .populate("stage", "name code")
      .sort({ lastMessageAt: -1 })
      .limit(200);
    return res.json({ rooms });
  } catch (error) {
    return handleError(res, error, "Unable to list chat rooms.");
  }
};

export const createChatRoom = async (req, res) => {
  try {
    const { name, type = "direct", memberIds = [], classroom, stage } = req.body || {};
    const me = req.user._id;
    if (!["direct", "group", "class", "stage"].includes(type)) throw badRequest("Invalid room type.");
    if (!Array.isArray(memberIds) || memberIds.length > 60) throw badRequest("Too many members.");
    if (memberIds.some((id) => !mongoose.Types.ObjectId.isValid(String(id)))) throw badRequest("Invalid member ID.");
    if ((classroom && !mongoose.Types.ObjectId.isValid(String(classroom))) || (stage && !mongoose.Types.ObjectId.isValid(String(stage)))) throw badRequest("Invalid class or stage.");
    if (String(name || "").length > 120) throw badRequest("Room name is too long.");

    const allMemberIds = [...new Set([String(me), ...memberIds.map(String)])];

    const members = await userModel.find({ _id: { $in: allMemberIds } }).select("_id role");
    if (members.length !== allMemberIds.length) throw badRequest("One or more members not found.");
    // Parents/students may only open chats with school staff, never harvest
    // other parents/students; nobody may add a student account directly.
    const STAFF = ["admin","school_admin","vice_principal","teacher","supervisor","floor_supervisor","transport_manager","bus_supervisor","driver","accountant","accounting_manager","receptionist","security","cleaner","nurse"];
    const others = members.filter((m) => String(m._id) !== String(me));
    if (others.some((m) => m.role === "student")) throw badRequest("Student accounts cannot be added to chat rooms.");
    if (!STAFF.includes(req.user.role) && others.some((m) => !STAFF.includes(m.role))) throw badRequest("You can only chat with school staff.");

    if (type === "direct" && allMemberIds.length === 2) {
      const existing = await schoolChatRoomModel.findOne({
        type: "direct",
        members: { $all: allMemberIds, $size: 2 },
        isActive: true,
      });
      if (existing) {
        await existing.populate("members", "name email employeeId role phone jobTitle");
        await existing.populate("createdBy", "name email employeeId role");
        return res.json({ room: existing, created: false });
      }
    }

    const room = await schoolChatRoomModel.create({
      name: name || "",
      type,
      classroom: classroom || null,
      stage: stage || null,
      createdBy: me,
      members: allMemberIds,
    });
    await room.populate("members", "name email employeeId role phone jobTitle");
    await room.populate("createdBy", "name email employeeId role");
    await room.populate("classroom", "name section academicYear");
    await room.populate("stage", "name code");

    return res.status(201).json({ message: "Chat room created.", room, created: true });
  } catch (error) {
    return handleError(res, error, "Unable to create chat room.");
  }
};

export const listMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { before, limit = 50 } = req.query;

    const room = await schoolChatRoomModel.findOne({ _id: roomId, isActive: true });
    if (!room) return res.status(404).json({ message: "Chat room not found." });
    if (!room.members.includes(req.user._id)) return res.status(403).json({ message: "You are not a member of this room." });

    const filter = { room: roomId, isDeleted: false };
    if (before) filter.createdAt = { $lt: new Date(before) };

    const messages = await schoolChatMessageModel.find(filter)
      .populate("sender", "name email employeeId role phone jobTitle")
      .sort({ createdAt: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    return res.json({ messages: messages.reverse() });
  } catch (error) {
    return handleError(res, error, "Unable to load messages.");
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content, messageType = "text", attachmentUrl, attachmentName } = req.body || {};

    const room = await schoolChatRoomModel.findOne({ _id: roomId, isActive: true });
    if (!room) return res.status(404).json({ message: "Chat room not found." });
    if (!room.members.includes(req.user._id)) return res.status(403).json({ message: "You are not a member of this room." });

    if (!content && messageType === "text") throw badRequest("Message content is required.");
    if (!["text", "image", "file", "system"].includes(messageType)) throw badRequest("Invalid message type.");
    if (String(content || "").length > 4000) throw badRequest("Message is too long.");
    if (attachmentUrl && !isSafeHttpUrl(attachmentUrl)) throw badRequest("Attachment link must be a valid http(s) URL.");
    if (String(attachmentName || "").length > 200) throw badRequest("Attachment name is too long.");

    const message = await schoolChatMessageModel.create({
      room: roomId,
      sender: req.user._id,
      content: content || "",
      messageType,
      attachmentUrl: attachmentUrl || "",
      attachmentName: attachmentName || "",
      readBy: [req.user._id],
    });

    await message.populate("sender", "name email employeeId role phone jobTitle");

    await schoolChatRoomModel.findByIdAndUpdate(roomId, {
      lastMessageAt: new Date(),
    });

    return res.status(201).json({ message: "Message sent.", message });
  } catch (error) {
    return handleError(res, error, "Unable to send message.");
  }
};

export const markRead = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await schoolChatRoomModel.findOne({ _id: roomId, members: req.user._id, isActive: true });
    if (!room) return res.status(404).json({ message: "Chat room not found." });

    await schoolChatMessageModel.updateMany(
      { room: roomId, readBy: { $ne: req.user._id }, isDeleted: false },
      { $addToSet: { readBy: req.user._id } }
    );
    return res.json({ message: "Messages marked as read." });
  } catch (error) {
    return handleError(res, error, "Unable to mark messages as read.");
  }
};
