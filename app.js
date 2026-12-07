"use strict";
const get = id => document.getElementById(id);
const key = "qdlaser.customer-desk.v1";
const seed = window.SEED;
const customers = seed.customers;
const knownIds = new Set(customers.map(customer => customer.id));
const statuses = ["待发送", "已发送", "已回复", "待跟进", "退信", "暂缓", "停止联系"];
const fields = ["status", "first", "last", "due", "reply", "next"];
const dateFields = ["first", "last", "due"];
const collator = new Intl.Collator("zh-CN");
let edits = {};

function validate(data) {
  if (!data || data.version !== 1 || !data.edits || typeof data.edits !== "object" || Array.isArray(data.edits)) {
    throw new Error("文件格式不匹配。");
  }
  const entries = Object.entries(data.edits);
  if (entries.some(([id, item]) => !knownIds.has(id) || !item || typeof item !== "object" ||
    fields.some(field => typeof item[field] !== "string") ||
    dateFields.some(field => item[field] && !/^\d{4}-\d{2}-\d{2}$/.test(item[field])) ||
    !Array.isArray(item.log) || item.log.some(event => !event || typeof event.date !== "string" || typeof event.note !== "string"))) {
    throw new Error("备份中的客户或跟进记录无法识别。");
  }
  return Object.fromEntries(entries.map(([id, item]) => [id, {
    ...Object.fromEntries(fields.map(field => [field, item[field]])),
    log: item.log.map(({date, note}) => ({date, note}))
  }]));
}

try {
  const saved = localStorage.getItem(key);
  if (saved) edits = validate(JSON.parse(saved));
} catch {
  get("notice").textContent = "无法读取浏览器保存的记录，可导入之前的备份。";
}
const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[character]);
const today = () => new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Shanghai"}).format(new Date());
const current = customer => ({...customer, ...edits[customer.id]});
const dateOrDash = value => escape(value || "—");
const sent = customer => Boolean(customer.first || ["已发送", "已回复", "退信"].includes(customer.status));
const due = customer => Boolean(customer.due && customer.due <= today() && !["停止联系","退信","暂缓"].includes(customer.status));
const shortcuts = [
  ["全部客户", () => true], ["已发送", sent], ["待跟进", customer => customer.status === "待跟进" || due(customer)],
  ["有客户回信", customer => customer.status === "已回复" || Boolean(customer.reply?.trim())]
];
let activeShortcut = 0;
const options = (values, selected = "") => values.map(value =>
  '<option value="' + escape(value) + '"' + (value === selected ? " selected" : "") + ">" + escape(value) + "</option>"
).join("");
function listOptions(id, label, values) {
  const select = get(id);
  const selected = select.value;
  select.innerHTML = '<option value="">' + label + "</option>" +
    options([...new Set(values.filter(Boolean))].sort(collator.compare), selected);
}
function render() {
  const records = customers.map(current);
  listOptions("priority", "全部优先级", records.map(customer => customer.priority));
  listOptions("country", "全部国家", records.map(customer => customer.country));
  listOptions("status", "全部状态", records.map(customer => customer.status));
  get("stats").innerHTML = shortcuts.map(([label, match], index) =>
    '<button class="stat" data-filter="' + index + '" aria-pressed="' + (index === activeShortcut) + '"><strong>' +
    records.filter(match).length + "</strong><span>" + label + "</span></button>"
  ).join("");
  const query = get("search").value.trim().toLowerCase();
  const matchShortcut = shortcuts[activeShortcut][1];
  const visible = records.filter(item => matchShortcut(item) &&
    ["priority","country","status"].every(field => !get(field).value || item[field] === get(field).value) &&
    [item.name,item.contact,item.email,item.products,item.id].join(" ").toLowerCase().includes(query));
  get("count").textContent = "显示 " + visible.length + " 家客户，共 " + records.length + " 家";
  get("rows").innerHTML = visible.map(item => {
    const color = item.status === "已回复" ? "reply" : item.status === "已发送" ? "sent" : "";
    return '<tr><td><button class="company" data-id="' + escape(item.id) + '">' + escape(item.name) +
      "</button></td><td>" + dateOrDash(item.country) + "</td><td>" + dateOrDash(item.priority) + "</td><td>" +
      dateOrDash(item.products) + '</td><td><span class="pill ' + color + '">' + escape(item.status) +
      "</span></td><td>" + dateOrDash(item.last) + "</td><td>" + dateOrDash(item.due) + "</td></tr>";
  }).join("") || '<tr><td colspan="7" class="empty">没有符合条件的客户。</td></tr>';
}
function safeLink(value, label) {
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol)) return '<a target="_blank" rel="noopener" href="' + escape(url.href) + '">' + label + "</a>";
  } catch {}
  return "";
}
function show(customer, notice = "") {
  const item = current(customer);
  get("detail-title").textContent = item.name;
  const facts = [["客户编号",item.id],["地区与业务",[item.country,item.type].filter(Boolean).join(" · ")],
    ["联系人",[item.contact,item.email].filter(Boolean).join(" · ")],["推荐产品",item.products],
    ["业务证据或需求",item.evidence],["开发切入点",item.angle],["旧联系历史",item.history]];
  const links = [safeLink(item.web,"客户官网"),safeLink(item.source,"邮箱来源"),safeLink(item.proof,"业务证据")].filter(Boolean);
  const logs = [
    ...seed.activity.filter(event => event.id === item.id).map(event => ({
      date:event.date, note:[event.type,event.subject,event.result,event.notes].filter(Boolean).join(" · ")
    })), ...(item.log ?? [])
  ].reverse().sort((a,b) => b.date.localeCompare(a.date));
  get("inside").innerHTML = facts.filter(([,value]) => value).map(([label,value]) =>
    '<p class="detail"><b>' + label + "　</b>" + escape(value) + "</p>").join("") +
    (links.length ? '<div class="actions">' + links.join("") + "</div>" : "") +
    '<h3>跟进记录</h3><form id="edit-form"><div class="formgrid"><label>跟进状态<select name="status">' +
    options([...new Set([item.status,...statuses].filter(Boolean))],item.status) + "</select></label>" +
    [["first","首封日期"],["last","最近联系"],["due","下次跟进"]].map(([field,label]) =>
      '<label>' + label + '<input type="date" name="' + field + '" value="' + escape(item[field]) + '"></label>').join("") +
    '<label class="wide">回信摘要<textarea name="reply">' + escape(item.reply) +
    '</textarea></label><label class="wide">下一步<textarea name="next">' + escape(item.next) +
    '</textarea></label><label class="wide">新增活动备注<textarea name="note"></textarea></label></div>' +
    '<div class="actions"><button type="submit" class="btn primary">保存跟进</button></div></form>' +
    '<p id="edit-note" class="notice" role="status">' + escape(notice) + "</p>" +
    (item.draft ? '<h3>12 月 7 日开发信</h3><p>' + escape(item.draft.subject) +
      '</p><button class="btn" id="copy">复制邮件正文</button><pre>' + escape(item.draft.body) + "</pre>" : "") +
    "<h3>活动时间线</h3>" + (logs.map(log => '<p class="event"><b>' + escape(log.date) + "</b>　" +
      escape(log.note) + "</p>").join("") || "<p>暂无活动记录。</p>");
  get("edit-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated = Object.fromEntries(fields.map(field => [field, String(form.get(field) ?? "").trim()]));
    const note = String(form.get("note") ?? "").trim();
    updated.log = [...(item.log ?? [])];
    if (note || updated.status !== item.status) {
      const changes = updated.status === item.status ? [] : ["状态更新为「" + updated.status + "」"];
      if (note) changes.push(note);
      updated.log.push({date:today(),note:changes.join(" · ")});
    }
    try {
      save({...edits,[item.id]:updated});
      render();
      get("edit-form").elements.note.value = "";
      show(customer,"已保存跟进记录。");
    } catch {
      get("edit-note").textContent = "浏览器未能保存这次修改。";
    }
  });
  if (item.draft) get("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(item.draft.body);
      get("copy").textContent = "已复制";
    } catch {
      get("copy").textContent = "请选中文本后复制";
    }
  };
  if (!get("detail").open) get("detail").showModal();
}
function save(updated) {
  localStorage.setItem(key, JSON.stringify({version:1,edits:updated}));
  edits = updated;
}
get("stats").onclick = event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeShortcut = Number(button.dataset.filter);
  ["search","priority","country","status"].forEach(id => { get(id).value = ""; });
  render();
  get("stats").querySelector('[data-filter="' + activeShortcut + '"]').focus();
};
get("rows").onclick = event => {
  const button = event.target.closest("[data-id]");
  if (button) show(customers.find(item => item.id === button.dataset.id));
};
["priority","country","status"].forEach(id => get(id).addEventListener("change", render));
get("search").addEventListener("input", render);
get("close").onclick = () => get("detail").close();
get("export").onclick = () => {
  const data = new Blob([JSON.stringify({version:1,edits},null,2)],{type:"application/json"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(data);
  link.download = "QDLASER_Followup_" + today() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
get("restore").onclick = () => get("upload").click();
get("upload").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = validate(JSON.parse(await file.text()));
    const collisions = Object.keys(imported).filter(id => edits[id]);
    if (collisions.length && !window.confirm("备份会覆盖 " + collisions.length + " 家客户在此浏览器中的编辑记录。继续导入吗？")) return;
    save({...edits,...imported});
    render();
    get("notice").textContent = "已导入 " + Object.keys(imported).length + " 家客户的跟进记录。";
  } catch {
    get("notice").textContent = "导入失败，请选择从本工作台导出的 JSON 备份。";
  } finally {
    event.target.value = "";
  }
};
render();
