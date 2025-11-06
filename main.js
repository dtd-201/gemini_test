const form = document.getElementById("composer");
const textInput = document.getElementById("textInput");
const fileInput = document.getElementById("fileInput");
const messages = document.getElementById("messages");

const { apiKey, model } = window.GEMINI_CONFIG;

// Hàm hiển thị tin nhắn
function addMessage(text, sender = "bot", isHTML = false) {
  const msg = document.createElement("div");
  msg.className = `message ${sender}`;
  msg.innerHTML = isHTML ? text : marked.parse(text || "");
  messages.appendChild(msg);
  messages.scrollTop = messages.scrollHeight;
  hljs.highlightAll();
}

// Loading hiệu ứng
function addLoading() {
  const el = document.createElement("div");
  el.className = "message bot";
  el.innerHTML = `
    <span class="loading-dot"></span>
    <span class="loading-dot"></span>
    <span class="loading-dot"></span>
  `;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

// Xử lý submit
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = textInput.value.trim();
  const file = fileInput.files[0];

  if (!text && !file) return;

  addMessage(text, "user");
  textInput.value = "";
  fileInput.value = "";

  const loadingEl = addLoading();

  try {
    const reply = await callGeminiAPI(text, file);
    loadingEl.remove();
    addMessage(reply, "bot");
  } catch (err) {
    console.error("Error:", err);
    loadingEl.remove();
    addMessage("❌ Lỗi khi gọi API. Vui lòng kiểm tra API key hoặc quota.", "bot");
  }
});

// Hàm gọi API Gemini
async function callGeminiAPI(prompt, imageFile) {
  const parts = [];

  if (prompt) parts.push({ text: prompt });

  if (imageFile) {
    const base64 = await toBase64(imageFile);
    parts.push({
      inline_data: {
        mime_type: imageFile.type,
        data: base64.split(",")[1],
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(JSON.stringify(data, null, 2));
  }

  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Không có phản hồi.";
  return reply;
}

// Chuyển ảnh sang Base64
function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
