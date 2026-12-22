// A small browser simulation of how TaskFlow works: one admin window and two
// client windows. It is not the real app. It shows the same ideas: the admin
// assigns tasks with due dates, sees who is connected, and messages clients;
// clients mark tasks as in progress or completed and the admin sees the change.
//
// Everything is built with DOM methods and textContent, so text typed into the
// demo is never treated as HTML.

const CLIENTS = [
  { id: "c1", name: "Client 1" },
  { id: "c2", name: "Client 2" },
];
const MAX_TASKS = 8;
const LOG_LINES = 5;
const STATUS = {
  assigned: { label: "Assigned", phrase: "assigned", cls: "" },
  progress: { label: "In progress", phrase: "in progress", cls: "status--progress" },
  done: { label: "Completed", phrase: "completed", cls: "status--done" },
};

const names = new Intl.ListFormat("en", { style: "long", type: "conjunction" });
const clientName = (id) => CLIENTS.find((client) => client.id === id).name;
const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return toISO(d); };
const formatDue = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(y, m - 1, d));
};
const formatTime = (date) => new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value == null) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

function seed() {
  const state = {
    online: { c1: true, c2: true },
    tasks: [],
    messages: { c1: null, c2: null },
    log: [],
    nextId: 1,
  };
  state.tasks.push({ id: state.nextId++, title: "Update the inventory sheet", clientId: "c1", due: inDays(3), status: "assigned" });
  state.log = ["Admin assigned “Update the inventory sheet” to Client 1.", "Client 1 and Client 2 are connected."];
  return state;
}

export function initTaskflowDemo() {
  const stage = document.querySelector("[data-sim-stage]");
  const resetButton = document.querySelector("[data-sim-reset]");
  if (!stage) return;

  let state = seed();
  const refs = {};

  /* ---------- Build the static parts once ---------- */

  const fieldFor = (id, label, control) => el("div", { class: "field" }, el("label", { for: id, text: label }), control);

  refs.clientSelect = el("select", { id: "sim-client", name: "client" });
  refs.messageTarget = el("select", { id: "sim-to", name: "to" }, el("option", { value: "all", text: "Everyone" }));
  CLIENTS.forEach((client) => {
    refs.clientSelect.append(el("option", { value: client.id, text: client.name }));
    refs.messageTarget.append(el("option", { value: client.id, text: client.name }));
  });
  refs.title = el("input", { id: "sim-task", name: "task", type: "text", maxlength: "60", placeholder: "e.g. Prepare weekly report", autocomplete: "off" });
  refs.due = el("input", { id: "sim-due", name: "due", type: "date", min: toISO(new Date()), value: inDays(2) });
  refs.taskError = el("p", { class: "form__error", "aria-live": "polite" });
  refs.message = el("input", { id: "sim-msg", name: "message", type: "text", maxlength: "80", placeholder: "e.g. Team meeting at 3 PM", autocomplete: "off" });
  refs.messageError = el("p", { class: "form__error", "aria-live": "polite" });

  const taskForm = el("form", { class: "form", novalidate: true },
    el("div", { class: "form__row" }, fieldFor("sim-task", "Task", refs.title)),
    el("div", { class: "form__row form__row--two" }, fieldFor("sim-client", "Assign to", refs.clientSelect), fieldFor("sim-due", "Due date", refs.due)),
    el("button", { class: "button button--sm button--primary form__submit", type: "submit", text: "Assign task" }),
    refs.taskError,
  );
  const messageForm = el("form", { class: "form", novalidate: true },
    el("div", { class: "form__row form__row--msg" }, fieldFor("sim-msg", "Message", refs.message), fieldFor("sim-to", "Send to", refs.messageTarget)),
    el("button", { class: "button button--sm form__submit", type: "submit", text: "Send message" }),
    refs.messageError,
  );

  refs.clients = el("div", { class: "clients" });
  refs.adminTasks = el("div", { class: "tasks" });

  refs.admin = el("section", { class: "pane pane--admin", "aria-labelledby": "pane-admin" },
    el("div", { class: "pane__head" }, el("h5", { class: "pane__title", id: "pane-admin", text: "Admin" }), el("span", { class: "pane__sub", text: "Server window" })),
    el("div", {}, el("p", { class: "pane__label", text: "Clients" }), refs.clients),
    taskForm,
    messageForm,
    el("div", { class: "pane__body" }, el("p", { class: "pane__label", text: "Tasks and their status" }), refs.adminTasks),
  );

  refs.panes = {};
  refs.client = {};
  const clientPanes = CLIENTS.map((client) => {
    const r = refs.client[client.id] = {
      conn: el("span", { class: "conn" }),
      toggle: el("button", { class: "button button--xs", type: "button", "data-action": "toggle", "data-client": client.id }),
      message: el("div"),
      tasks: el("div", { class: "tasks" }),
    };
    const pane = el("section", { class: "pane pane--client", "aria-labelledby": `pane-${client.id}` },
      el("div", { class: "pane__head" }, el("h5", { class: "pane__title", id: `pane-${client.id}`, text: client.name }), el("div", { class: "pane__tools" }, r.conn, r.toggle)),
      el("div", { class: "pane__body" },
        el("div", {}, el("p", { class: "pane__label", text: "Message from admin" }), r.message),
        el("div", {}, el("p", { class: "pane__label", text: "My tasks" }), r.tasks),
      ),
    );
    refs.panes[client.id] = pane;
    return pane;
  });
  refs.panes.admin = refs.admin;

  refs.logList = el("ol", { role: "list" });
  const log = el("div", { class: "sim__log", role: "log", "aria-label": "Activity log" }, el("p", { class: "sim__log-title", text: "Activity" }), refs.logList);

  stage.append(el("div", { class: "sim__grid" }, refs.admin, el("div", { class: "sim__clients" }, ...clientPanes)), log);

  /* ---------- Helpers ---------- */

  const flash = (id) => {
    const pane = refs.panes[id];
    if (!pane) return;
    pane.classList.remove("is-flash");
    void pane.offsetWidth; // restart the animation
    pane.classList.add("is-flash");
  };

  const say = (line) => {
    state.log.unshift(line);
    state.log.length = Math.min(state.log.length, LOG_LINES);
    refs.logList.prepend(el("li", { text: line }));
    while (refs.logList.children.length > LOG_LINES) refs.logList.lastElementChild.remove();
  };

  const paintLog = () => refs.logList.replaceChildren(...state.log.map((line) => el("li", { text: line })));

  const taskNode = (task, { actions }) => {
    const status = STATUS[task.status];
    const row = el("div", { class: "task__row" },
      el("span", { class: "task__title", text: task.title }),
      el("span", { class: `status ${status.cls}`.trim(), text: status.label }),
    );
    const meta = el("span", { class: "task__meta", text: actions ? `Due ${formatDue(task.due)}` : `${clientName(task.clientId)}, due ${formatDue(task.due)}` });
    const node = el("div", { class: "task", "data-task": task.id }, row, meta);
    if (actions && task.status !== "done") {
      const online = state.online[task.clientId];
      const buttons = el("div", { class: "task__actions" });
      const add = (action, label) => buttons.append(el("button", {
        class: "button button--xs", type: "button", disabled: !online,
        "data-action": action, "data-task": task.id, "data-key": `${task.id}:${action}`,
      }, label, el("span", { class: "visually-hidden", text: ` task “${task.title}”` })));
      if (task.status === "assigned") add("start", "Start");
      add("complete", "Complete");
      node.append(buttons);
    }
    return node;
  };

  /* ---------- Render the changing parts ---------- */

  const renderAdmin = () => {
    refs.clients.replaceChildren(...CLIENTS.map((client) => {
      const on = state.online[client.id];
      return el("span", { class: on ? "conn" : "conn conn--off", text: `${client.name} ${on ? "connected" : "offline"}` });
    }));

    for (const select of [refs.clientSelect, refs.messageTarget]) {
      for (const option of select.options) {
        if (option.value === "all") continue;
        const on = state.online[option.value];
        option.textContent = on ? clientName(option.value) : `${clientName(option.value)} (offline)`;
        option.disabled = select === refs.clientSelect && !on;
      }
    }
    if (refs.clientSelect.selectedOptions[0]?.disabled) {
      const firstOnline = [...refs.clientSelect.options].find((option) => !option.disabled);
      if (firstOnline) refs.clientSelect.value = firstOnline.value;
    }

    refs.adminTasks.replaceChildren(...(state.tasks.length
      ? state.tasks.map((task) => taskNode(task, { actions: false }))
      : [el("p", { class: "empty", text: "No tasks yet. Assign one above." })]));
  };

  const renderClient = (id) => {
    const r = refs.client[id];
    const on = state.online[id];
    r.conn.className = on ? "conn" : "conn conn--off";
    r.conn.textContent = on ? "Connected" : "Offline";
    r.toggle.textContent = on ? "Disconnect" : "Connect";
    refs.panes[id].classList.toggle("is-offline", !on);

    const message = state.messages[id];
    r.message.replaceChildren(message
      ? el("p", { class: "msg" }, message.text, el("span", { class: "msg__time", text: `Received at ${formatTime(message.time)}` }))
      : el("p", { class: "empty", text: "No messages yet." }));

    const mine = state.tasks.filter((task) => task.clientId === id);
    r.tasks.replaceChildren(...(mine.length
      ? mine.map((task) => taskNode(task, { actions: true }))
      : [el("p", { class: "empty", text: "No tasks assigned." })]));
  };

  const render = () => {
    const active = document.activeElement;
    const key = active instanceof HTMLElement && stage.contains(active) ? active.dataset.key : null;
    const taskId = active instanceof HTMLElement ? active.dataset.task : null;
    const toggleId = active instanceof HTMLElement && active.dataset.action === "toggle" ? active.dataset.client : null;

    renderAdmin();
    CLIENTS.forEach((client) => renderClient(client.id));

    // Rebuilding the lists drops focus; put it back somewhere sensible.
    if (key) {
      const same = stage.querySelector(`[data-key="${key}"]:not(:disabled)`);
      const sibling = stage.querySelector(`.task[data-task="${taskId}"] button:not(:disabled)`);
      (same || sibling)?.focus();
      if (document.activeElement === document.body) {
        // The task has no buttons left (it is completed): move to its client's connect button.
        const owner = state.tasks.find((task) => task.id === Number(taskId))?.clientId;
        stage.querySelector(`[data-action="toggle"][data-client="${owner}"]`)?.focus();
      }
    }
    if (toggleId) stage.querySelector(`[data-action="toggle"][data-client="${toggleId}"]`)?.focus();
  };

  /* ---------- Actions ---------- */

  const assign = (title, clientId, due) => {
    state.tasks.push({ id: state.nextId++, title, clientId, due, status: "assigned" });
    say(`Admin assigned “${title}” to ${clientName(clientId)}, due ${formatDue(due)}.`);
    render();
    flash(clientId);
  };

  const setStatus = (taskId, status) => {
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task || !state.online[task.clientId]) return;
    task.status = status;
    say(`${clientName(task.clientId)} marked “${task.title}” as ${STATUS[status].phrase}.`);
    render();
    flash("admin");
  };

  const sendMessage = (text, to) => {
    const targets = to === "all" ? CLIENTS.map((client) => client.id) : [to];
    const reached = targets.filter((id) => state.online[id]);
    const missed = targets.filter((id) => !state.online[id]);
    const now = new Date();
    reached.forEach((id) => { state.messages[id] = { text, time: now }; });
    if (reached.length) say(`Admin sent “${text}” to ${names.format(reached.map(clientName))}.`);
    if (missed.length) say(`${names.format(missed.map(clientName))} ${missed.length > 1 ? "are" : "is"} offline and did not get the message.`);
    render();
    reached.forEach(flash);
  };

  const toggleConnection = (id) => {
    state.online[id] = !state.online[id];
    say(`${clientName(id)} ${state.online[id] ? "connected" : "disconnected"}.`);
    render();
    flash("admin");
  };

  /* ---------- Events ---------- */

  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = refs.title.value.trim();
    const clientId = refs.clientSelect.value;
    refs.taskError.textContent = "";
    if (!title) { refs.taskError.textContent = "Enter a task title."; refs.title.focus(); return; }
    if (!refs.due.value) { refs.taskError.textContent = "Choose a due date."; refs.due.focus(); return; }
    if (!state.online[clientId]) { refs.taskError.textContent = "No client is connected. Connect one first."; return; }
    if (state.tasks.length >= MAX_TASKS) { refs.taskError.textContent = `The demo holds ${MAX_TASKS} tasks. Reset the demo to start again.`; return; }
    assign(title, clientId, refs.due.value);
    refs.title.value = "";
    refs.title.focus();
  });

  messageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = refs.message.value.trim();
    refs.messageError.textContent = "";
    if (!text) { refs.messageError.textContent = "Enter a message."; refs.message.focus(); return; }
    sendMessage(text, refs.messageTarget.value);
    refs.message.value = "";
    refs.message.focus();
  });

  stage.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button[data-action]") : null;
    if (!button || button.disabled) return;
    const { action, task, client } = button.dataset;
    if (action === "toggle") toggleConnection(client);
    if (action === "start") setStatus(Number(task), "progress");
    if (action === "complete") setStatus(Number(task), "done");
  });

  if (resetButton) {
    resetButton.hidden = false;
    resetButton.addEventListener("click", () => {
      state = seed();
      refs.title.value = "";
      refs.message.value = "";
      refs.due.value = inDays(2);
      refs.taskError.textContent = "";
      refs.messageError.textContent = "";
      render();
      paintLog();
    });
  }

  render();
  paintLog();
}
