/**
 * Direct messages between signed-in students.
 * Data lives in Supabase tables created by supabase/migrations/0002_direct_messages.sql.
 */

import { watchAuthState } from "./auth.js";
import { getSupabase } from "./supabase.js";

const gate = document.getElementById("messages-gate");
const panel = document.getElementById("messages-panel");
const status = document.getElementById("messages-status");
const list = document.getElementById("conversation-list");
const newButton = document.getElementById("new-conversation-btn");
const newPanel = document.getElementById("new-conversation");
const newForm = document.getElementById("new-conversation-form");
const cancelNew = document.getElementById("cancel-new");
const recipientSelect = document.getElementById("recipient-select");
const itemKeyInput = document.getElementById("item-key");
const itemTitleInput = document.getElementById("item-title");
const threadEmpty = document.getElementById("thread-empty");
const thread = document.getElementById("thread");
const threadTitle = document.getElementById("thread-title");
const threadSubtitle = document.getElementById("thread-subtitle");
const threadMessages = document.getElementById("thread-messages");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");

let supabase = null;
let user = null;
let directory = new Map();
let conversations = [];
let current = null;
let messages = [];
let subscribed = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(message) {
  status.textContent = message || "";
}

function friendlyError(error) {
  const message = String(error?.message || "");
  const lower = message.toLowerCase();

  if (message.includes("student_directory")) {
    return "The messages tables are not set up yet. Run supabase/migrations/0002_direct_messages.sql in the Supabase SQL Editor.";
  }
  if (lower.includes("duplicate")) {
    return "That conversation already exists. Open it from the list.";
  }
  if (error?.code === "42501" || lower.includes("row level security")) {
    return "The database rejected the request. Check the messages migration and its policies.";
  }
  return "Something went wrong with messages. Please try again.";
}

function otherParticipant(conversation) {
  return conversation.user_a === user.id ? conversation.user_b : conversation.user_a;
}

function nameOf(id) {
  return directory.get(id) || "Another student";
}

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

async function loadDirectory() {
  const { data, error } = await supabase
    .from("student_directory")
    .select("id, name")
    .neq("id", user.id)
    .order("name", { ascending: true });

  if (error) throw error;

  directory = new Map((data || []).map((student) => [student.id, student.name]));
  recipientSelect.replaceChildren(el("option", "", "Choose a student"));
  for (const student of data || []) {
    const option = el("option", "", student.name);
    option.value = student.id;
    recipientSelect.append(option);
  }
}

async function loadConversations() {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (error) throw error;
  conversations = data || [];

  const previews = new Map();
  if (conversations.length) {
    const { data: latest } = await supabase
      .from("messages")
      .select("conversation_id, body")
      .order("created_at", { ascending: false });
    for (const message of latest || []) {
      if (!previews.has(message.conversation_id)) {
        previews.set(message.conversation_id, message.body);
      }
    }
  }

  list.replaceChildren();
  if (!conversations.length) {
    list.append(el("p", "conversation-empty", "No conversations yet. Start one with another student."));
    return;
  }

  for (const conversation of conversations) {
    const button = el("button", "conversation-item");
    button.type = "button";
    button.dataset.conversation = conversation.id;
    button.setAttribute("aria-current", String(current?.id === conversation.id));
    button.append(
      el("strong", "", nameOf(otherParticipant(conversation))),
      el("span", "", conversation.item_title || previews.get(conversation.id) || "New conversation")
    );
    list.append(button);
  }
}

function renderMessages() {
  threadMessages.replaceChildren();
  const seen = new Set();

  for (const message of messages) {
    if (seen.has(message.id)) continue;
    seen.add(message.id);

    const mine = message.sender_id === user.id;
    const bubble = el("div", `bubble${mine ? " bubble--mine" : ""}`);
    bubble.append(el("span", "bubble__body", message.body), el("span", "bubble__meta", formatTime(message.created_at)));
    threadMessages.append(bubble);
  }

  threadMessages.scrollTop = threadMessages.scrollHeight;
}

async function openConversation(id) {
  const conversation = conversations.find((item) => item.id === id);
  if (!conversation) return;

  current = conversation;
  threadEmpty.hidden = true;
  thread.hidden = false;

  threadTitle.textContent = nameOf(otherParticipant(conversation));
  threadSubtitle.textContent = conversation.item_title
    ? `About: ${conversation.item_title}`
    : "General conversation";

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (error) {
    setStatus(friendlyError(error));
    return;
  }

  messages = data || [];
  renderMessages();
  list.querySelectorAll("[data-conversation]").forEach((button) => {
    button.setAttribute("aria-current", String(button.dataset.conversation === id));
  });
}

function subscribeToMessages() {
  if (subscribed) return;
  subscribed = true;

  supabase
    .channel("sharehub-messages")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
      const incoming = payload.new;
      if (!current || incoming.conversation_id !== current.id) {
        loadConversations();
        return;
      }
      messages.push(incoming);
      renderMessages();
    })
    .subscribe();
}

function showNewPanel(show) {
  newPanel.hidden = !show;
  newButton.hidden = show;
  if (show) recipientSelect.focus();
}

async function applyUrlHints() {
  const params = new URLSearchParams(window.location.search);
  const to = params.get("to");
  const itemKey = params.get("item") || "";

  if (to && directory.has(to)) {
    recipientSelect.value = to;
    const existing = conversations.find((conversation) =>
      otherParticipant(conversation) === to && conversation.item_key === itemKey
    );
    if (existing) {
      await openConversation(existing.id);
      return;
    }
  }

  if (params.has("item")) itemKeyInput.value = itemKey;
  if (params.has("title")) itemTitleInput.value = params.get("title");
  if (to || params.has("item") || params.has("title")) showNewPanel(true);
}

async function startConversation(event) {
  event.preventDefault();
  setStatus("");

  const recipient = recipientSelect.value;
  if (!recipient) {
    setStatus("Choose a student to message.");
    return;
  }

  const itemKey = itemKeyInput.value.trim();
  const itemTitle = itemTitleInput.value.trim();

  try {
    let { data, error } = await supabase
      .from("conversations")
      .insert({
        user_a: user.id,
        user_b: recipient,
        item_key: itemKey,
        item_title: itemTitle,
      })
      .select()
      .single();

    if (error && String(error.message).toLowerCase().includes("duplicate")) {
      const existing = conversations.find((conversation) => {
        const other = otherParticipant(conversation);
        return other === recipient && conversation.item_key === itemKey;
      });
      if (!existing) throw error;
      data = existing;
      error = null;
    }

    if (error) throw error;

    showNewPanel(false);
    newForm.reset();
    await loadConversations();
    await openConversation(data.id);
  } catch (error) {
    setStatus(friendlyError(error));
  }
}

async function sendMessage(event) {
  event.preventDefault();
  if (!current) return;

  const body = messageInput.value.trim();
  if (!body) return;

  setStatus("");
  const { error } = await supabase.from("messages").insert({
    conversation_id: current.id,
    sender_id: user.id,
    body,
  });

  if (error) {
    setStatus(friendlyError(error));
    return;
  }

  messageInput.value = "";
  const { data } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", current.id)
    .order("created_at", { ascending: true });
  messages = data || [];
  renderMessages();
}

list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-conversation]");
  if (button) openConversation(button.dataset.conversation);
});

// Preserve the full target (including ?item=&title=) through the login gate,
// so signing in lands back on this exact conversation pre-fill.
{
  const target = `${window.location.pathname.split("/").pop()}${window.location.search}`;
  gate.querySelectorAll('a[href="login.html"], a[href="register.html"]').forEach((link) => {
    link.href = `${link.getAttribute("href")}?next=${encodeURIComponent(target)}`;
  });
}

newButton.addEventListener("click", () => showNewPanel(true));
cancelNew.addEventListener("click", () => showNewPanel(false));
newForm.addEventListener("submit", startConversation);
messageForm.addEventListener("submit", sendMessage);

watchAuthState(async (signedInUser) => {
  user = signedInUser;

  if (!user) {
    gate.hidden = false;
    panel.hidden = true;
    newPanel.hidden = true;
    current = null;
    messages = [];
    return;
  }

  gate.hidden = true;
  panel.hidden = false;
  setStatus("");

  try {
    supabase = await getSupabase();
    await loadDirectory();
    await loadConversations();
    subscribeToMessages();
    await applyUrlHints();
  } catch (error) {
    setStatus(friendlyError(error));
  }
});
