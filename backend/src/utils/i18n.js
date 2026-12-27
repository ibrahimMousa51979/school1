import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.join(__dirname, "../locales");

// تحميل جميع ملفات اللغات الموجودة في مجلد locales تلقائياً
const translations = {};
const supportedLanguages = [];

fs.readdirSync(localesDir).forEach((file) => {
  if (file.endsWith(".json")) {
    const langCode = file.replace(".json", "").toLowerCase();
    const content = fs.readFileSync(path.join(localesDir, file), "utf-8");
    translations[langCode] = JSON.parse(content);
    supportedLanguages.push(langCode);
  }
});

// إرجاع قائمة اللغات المتاحة في النظام
export const getAvailableLanguages = () => supportedLanguages;

// دالة الترجمة الذكية (تتحقق من الرابط -> الترويسة -> إعدادات حساب الموظف -> الإنجليزية افتراضياً)
export const t = (req, key) => {
  const requestedLang =
    req.query?.lang ||
    req.headers["accept-language"]?.split(",")[0]?.split("-")[0] ||
    req.user?.language ||
    "en";

  const lang = translations[requestedLang?.toLowerCase()] ? requestedLang.toLowerCase() : "en";
  return translations[lang][key] || translations["en"][key] || key;
};
