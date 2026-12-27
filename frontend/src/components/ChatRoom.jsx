import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Send } from "lucide-react";
import api, { socketURL } from "../api/axiosClient.js";
import { io } from "socket.io-client";
import ChatUserList from "./ChatUserList.jsx";
import ChatMessage from "./ChatMessage.jsx";

export default function ChatRoom({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const me = currentUser?._id || currentUser?.id || "";
  const socketRef = useRef(null);
  const socketConnectedRef = useRef(false);
  const selectedRoomRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    api.get("/school/chat/users").then((r) => { if (active) setUsers(r.data.users || []); }).catch(() => {});
    api.get("/school/chat/rooms").then((r) => { if (active) setRooms(r.data.rooms || []); setLoading(false); }).catch(() => { if (active) setLoading(false); });

    const token = localStorage.getItem("school_token");
    const socket = io(socketURL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 3,
      timeout: 5000,
    });
    socketRef.current = socket;
    socket.on("connect", () => { socketConnectedRef.current = true; });
    socket.on("disconnect", () => { socketConnectedRef.current = false; });
    socket.on("connect_error", () => { socketConnectedRef.current = false; });

    socket.on("new_message", (data) => {
      if (!active) return;
      const msg = data.message;
      if (selectedRoomRef.current && String(msg.room) === String(selectedRoomRef.current._id)) {
        setMessages((prev) => (prev.some((m) => String(m._id) === String(msg._id)) ? prev : [...prev, msg]));
      }
      setRooms((prev) => prev.map((r) => (String(r._id) === String(msg.room) ? { ...r, lastMessageAt: msg.createdAt } : r)));
    });
    socket.on("user_joined", (data) => {
      if (active && selectedRoomRef.current && String(data.roomId) === String(selectedRoomRef.current._id)) {
        setNotice(data.user.name + (lang === "ar" ? " انضم إلى الغرفة" : " joined the room"));
        setTimeout(() => setNotice(""), 4000);
      }
    });
    socket.on("message_error", (data) => {
      if (active) setError(data.error || (lang === "ar" ? "تعذّر إرسال الرسالة." : "Unable to send message."));
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const openOrCreateRoom = async (u) => {
    try {
      const res = await api.post("/school/chat/rooms", { type: "direct", memberIds: [String(u._id)] });
      const room = res.data.room;
      setSelectedRoom(room);
      setSelectedUser(null);
      setError("");
      setMessages([]);
      setRooms((prev) => {
        const exists = prev.find((r) => String(r._id) === String(room._id));
        return exists ? prev.map((r) => (String(r._id) === String(room._id) ? room : r)) : [room, ...prev];
      });
    } catch (err) {
      setError(err.response?.data?.message || (lang === "ar" ? "تعذّر بدء المحادثة." : "Unable to start chat."))
    }
  };

  const loadMessages = useCallback(async (roomId) => {
    try {
      const res = await api.get(`/school/chat/rooms/${roomId}/messages`);
      setMessages(res.data.messages || []);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل الرسائل." : "Unable to load messages."))
    }
  }, [lang]);

  useEffect(() => {
    selectedRoomRef.current = selectedRoom;
    if (!selectedRoom) return;
    const roomId = String(selectedRoom._id);
    void loadMessages(roomId);
    if (socketConnectedRef.current) {
      socketRef.current?.emit("join_room", roomId);
      socketRef.current?.emit("mark_read", roomId);
    } else {
      api.post(`/school/chat/rooms/${roomId}/read`).catch(() => {});
    }
    // Poll every 4s when Socket.io is unavailable (e.g. Vercel serverless)
    const poll = setInterval(() => {
      if (!socketConnectedRef.current) {
        api.get(`/school/chat/rooms/${roomId}/messages`)
          .then((res) => { setMessages(res.data.messages || []); })
          .catch(() => {});
      }
    }, 4000);
    return () => clearInterval(poll);
  }, [selectedRoom, loadMessages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const content = input.trim();
    if (!content) return;
    if (!selectedRoom) return setError(lang === "ar" ? "اختر محادثة أو ابدأ محادثة أولاً." : "Please select or start a chat first.");
    const roomId = String(selectedRoom._id);
    setSending(true);
    setError("");
    try {
      setInput("");
      if (socketConnectedRef.current) {
        socketRef.current?.emit("send_message", {
          roomId,
          content,
          messageType: "text",
        });
        socketRef.current?.emit("mark_read", roomId);
      } else {
        const res = await api.post(`/school/chat/rooms/${roomId}/messages`, {
          content,
          messageType: "text",
        });
        const msg = res.data?.message;
        if (msg && msg._id) {
          setMessages((prev) => (prev.some((m) => String(m._id) === String(msg._id)) ? prev : [...prev, msg]));
          setRooms((prev) => prev.map((r) => (String(r._id) === roomId ? { ...r, lastMessageAt: msg.createdAt } : r)));
        }
        api.post(`/school/chat/rooms/${roomId}/read`).catch(() => {});
      }
      scrollToBottom();
    } catch (err) {
      setInput(content);
      setError(err.response?.data?.message || (lang === "ar" ? "فشل إرسال الرسالة." : "Failed to send message."));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <p className="state-msg loading-msg" style={{ padding: 20, color: "#6a7e8c" }}>{lang === "ar" ? "جارٍ تحميل الدردشة..." : "Loading chat..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c", padding: 12 }}>{error}</p>;

  const labels = {
    ar: { admin: "مدير النظام", school_admin: "مدير المدرسة/ مديرة المدرسة", vice_principal: "نائب المدير", teacher: "معلم", supervisor: "مشرف", parent: "ولي أمر", student: "طالب", guardian: "ولي أمر", nurse: "ممرض", security: "مسؤول الأمن", receptionist: "موظف استقبال", transport_manager: "مدير النقل", driver: "سائق", accountant: "محاسب", cleaner: "عامل نظافة", floor_supervisor: "مشرف طابق", bus_supervisor: "مشرف حافلة", accounting_manager: "مدير المحاسبة", direct: "مباشر", group: "مجموعة", class: "فصل", school: "مدرسة" },
    en: { admin: "System Admin", school_admin: "School Principal", vice_principal: "Vice Principal", teacher: "Teacher", supervisor: "Supervisor", parent: "Parent", student: "Student", guardian: "Guardian", nurse: "Nurse", security: "Security", receptionist: "Receptionist", transport_manager: "Transport Manager", driver: "Driver", accountant: "Accountant", cleaner: "Cleaner", floor_supervisor: "Floor Supervisor", bus_supervisor: "Bus Supervisor", accounting_manager: "Accounting Manager", direct: "Direct", group: "Group", class: "Class", school: "School" },
  }[lang];

  return (
    <section style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 0, height: "100vh", overflow: "hidden" }}>
      <aside style={{ borderRight: "1px solid #e2e8f0", background: "#fff", display: "flex", flexDirection: "column" }}>
        <header style={{ padding: "14px 16px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <strong style={{ fontSize: "1rem" }}>{lang === "ar" ? "المحادثات" : "Conversations"}</strong>
          </div>
        </header>
        <div style={{ padding: "8px 12px", borderBottom: "1px solid #e2e8f0", fontSize: "0.8rem", color: "#6a7e8c" }}>
          {lang === "ar" ? "اختر شخصًا لبدء محادثة جديدة أو افتح غرفة موجودة." : "Select someone to start a new chat or open an existing room."}
        </div>
        <div style={{ overflowY: "auto", flex: 1, padding: 8 }}>
          <ChatUserList onSelectUser={openOrCreateRoom} />
          {rooms.length > 0 && (
            <section style={{ marginTop: 12, borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
              <div style={{ fontSize: "0.8rem", color: "#6a7e8c", marginBottom: 6 }}>{lang === "ar" ? "المحادثات المفتوحة" : "Open rooms"}</div>
              {rooms.map((room) => (
                <button
                  key={room._id}
                  type="button"
                  onClick={() => { setSelectedRoom(room); setSelectedUser(null); setMessages([]); setError(""); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                    border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff",
                    color: "#17364b", cursor: "pointer", fontSize: "0.9rem",
                    width: "100%", textAlign: "right",
                  }}
                >
                  <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#e2e8f0", display: "grid", placeItems: "center", fontWeight: 700, color: "#176b49", flex: "0 0 auto" }}>
                    {(room.name || labels[room.type] || room.type || (lang === "ar" ? "غ" : "R")).charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {room.name || (room.type === "direct" ? (lang === "ar" ? "محادثة مباشرة" : "Direct chat") : labels[room.type] || room.type)}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#6a7e8c" }}>
                      {lang === "ar" ? "عدد الأعضاء: " : "Members: "}{room.members?.length || 0} ·
                      {labels[room.type] || room.type}
                    </div>
                  </div>
                </button>
              ))}
            </section>
          )}
        </div>
      </aside>

      <main style={{ display: "flex", flexDirection: "column", background: "#f3f7fa" }}>
        <header style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {!selectedRoom && selectedUser && (
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#e7eef2", display: "grid", placeItems: "center", fontWeight: 700, color: "#176b49" }}>
                {String(selectedUser.name || (lang === "ar" ? "م" : "U")).charAt(0).toUpperCase()}
              </div>
            )}
            {selectedRoom && (
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#dcfce7", display: "grid", placeItems: "center", fontWeight: 700, color: "#14532d" }}>
                {(selectedRoom.name || labels[selectedRoom.type] || selectedRoom.type || (lang === "ar" ? "غ" : "R")).charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                {!selectedRoom ? (selectedUser?.name || "") : (selectedRoom.name || labels[selectedRoom.type] || selectedRoom.type)}
              </div>
              <div style={{ fontSize: "0.78rem", color: "#6a7e8c" }}>
                {!selectedRoom ? (labels[selectedUser?.role] || selectedUser?.role) : (labels[selectedRoom.type] || selectedRoom.type) + " · " + (lang === "ar" ? "عدد الأعضاء: " : "Members: ") + (selectedRoom.members?.length || 0)}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button type="button" aria-label={lang === "ar" ? "إغلاق المحادثة" : "Close conversation"} title={lang === "ar" ? "إغلاق المحادثة" : "Close conversation"} onClick={() => { setSelectedRoom(null); setSelectedUser(null); setMessages([]); }} style={{ padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 6, background: "#fff", cursor: "pointer" }}>
              <Menu size={16} />
            </button>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
          {!selectedRoom && !selectedUser && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, color: "#6a7e8c", textAlign: "center" }}>
              <p>{lang === "ar" ? "اختر شخصًا لبدء الدردشة." : "Select someone to start chatting."}</p>
            </div>
          )}
          {selectedRoom && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
              {messages.length === 0 && (
                <p style={{ color: "#6a7e8c", fontSize: "0.9rem", alignSelf: "center" }}>{lang === "ar" ? "لا توجد رسائل بعد. ابدأ المحادثة." : "No messages yet. Start the conversation."}</p>
              )}
              {messages.map((msg) => (
                <ChatMessage key={msg._id} message={msg} me={me} lang={lang} />
              ))}
              <div ref={messagesEndRef} />
              {notice && <p style={{ color: "#15803d", fontSize: "0.8rem", alignSelf: "center" }}>{notice}</p>}
            </div>
          )}
        </div>

        <form onSubmit={sendMessage} style={{ padding: "10px 18px", borderTop: "1px solid #e2e8f0", background: "#fff" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === "ar" ? "اكتب رسالة..." : "Type a message..."}
              aria-label={lang === "ar" ? "اكتب رسالة" : "Type a message"}
              rows={1}
              style={{
                width: "100%", minHeight: 36, maxHeight: 120, padding: "10px 14px",
                border: "1px solid #cbd5e1", borderRadius: 10, fontFamily: "inherit", fontSize: "0.95rem",
                resize: "vertical", outline: "none",
              }}
            />
            <button type="submit" aria-label={lang === "ar" ? "إرسال الرسالة" : "Send message"} title={lang === "ar" ? "إرسال الرسالة" : "Send message"} disabled={sending || !input.trim() || !selectedRoom} style={{
              background: "#176b49", color: "#fff", border: 0, borderRadius: 10, padding: "10px 16px",
              fontWeight: 700, cursor: sending || !input.trim() || !selectedRoom ? "not-allowed" : "pointer", opacity: (sending || !input.trim() || !selectedRoom) ? 0.5 : 1,
            }}>
              {sending ? (lang === "ar" ? "جارٍ الإرسال..." : "Sending...") : <Send size={18} />}
            </button>
          </div>
        </form>
      </main>
    </section>
  );
}
