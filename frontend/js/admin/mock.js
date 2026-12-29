// =====================================================
// BoardEase – Local data store (frontend only)
// Starts with sample demo data. Business rules run in the browser and
// records are saved in localStorage until the backend is connected.
// =====================================================
const Mock = (() => {
  const KEY = "be_mock_db_v7";
  const round2 = (n) => Math.round(n * 100) / 100;
  const nextId = (arr) => Math.max(0, ...arr.map((x) => x.id)) + 1;
  const delay = (data, ms = 220) => new Promise((r) => setTimeout(() => r(structuredClone(data)), ms));
  const fail = (msg) => Promise.reject(new Error(msg));

  /* ---------- Business rules ---------- */
  const fullName = (t) => (t ? `${t.firstName} ${t.lastName}` : "—");

  function occupants(db, roomNumber) {
    return db.tenants.filter((t) => t.room === roomNumber && !t.moveOut && t.status === "active");
  }

  function roomView(db, r) {
    const occ = occupants(db, r.number).length;
    const status = occ === 0 ? "Vacant" : occ >= r.capacity ? "Full" : "Available";
    return { ...r, occupants: occ, available: r.capacity - occ, status };
  }

  // Reminder rules (Feature 7 and 9 of the paper)
  const PAYMENT_REMINDER_DAYS = 3;   // "three days before the established payment due date"
  const CONTRACT_REMINDER_DAYS = 30; // upcoming contract expiration

  // A tenant's stay in their assigned room (move-in to move-out)
  function staysOf(t) {
    return [{ room: t.room, from: t.moveIn, to: t.moveOut || null, current: !t.moveOut }];
  }

  // Days of a stay that fall inside a billing period (inclusive)
  function stayDays(stay, period) {
    const { start, end } = periodRange(period);
    const from = stay.from > start ? stay.from : start;
    const to = stay.to && stay.to < end ? stay.to : end;
    return to < from ? 0 : daysBetween(from, to);
  }

  function billView(db, b) {
    const pays = db.payments.filter((p) => p.billId === b.id);
    const charges = (b.charges || []).reduce((s, c) => s + c.amount, 0);
    const amount = round2(b.baseAmount + charges);
    const paid = round2(pays.filter((p) => p.status === "verified").reduce((s, p) => s + p.amount, 0));
    const balance = round2(Math.max(amount - paid, 0));
    const pending = pays.some((p) => p.status === "pending");
    let status = "Unpaid";
    if (balance <= 0) status = "Paid";
    else if (paid > 0) status = "Partial";
    else if (todayISO() > b.dueDate) status = "Overdue";
    const t = db.tenants.find((x) => x.id === b.tenantId);
    return { ...b, amount, paid, balance, status, pendingVerification: pending, tenantName: fullName(t) };
  }

  function computeUtility(reading) {
    const waterUse = round2(reading.waterCurr - reading.waterPrev);
    const elecUse = round2(reading.elecCurr - reading.elecPrev);
    const waterCharge = round2(waterUse * reading.waterRate);
    const elecCharge = round2(elecUse * reading.elecRate);
    return { waterUse, elecUse, waterCharge, elecCharge, total: round2(waterCharge + elecCharge) };
  }

  // Allocate room utility total among tenants by occupancy days
  function allocate(db, reading) {
    const calc = computeUtility(reading);
    const tenants = [];
    db.tenants.forEach((t) => {
      staysOf(t).filter((st) => st.room === reading.room).forEach((st) => {
        const days = stayDays(st, reading.period);
        if (days > 0) tenants.push({ tenant: t, stay: st, days });
      });
    });
    const totalDays = tenants.reduce((s, x) => s + x.days, 0);
    return {
      ...calc,
      totalDays,
      shares: tenants.map((x) => ({
        tenantId: x.tenant.id,
        tenantName: fullName(x.tenant),
        moveIn: x.stay.from,
        moveOut: x.stay.to,
        days: x.days,
        percent: totalDays ? round2((x.days / totalDays) * 100) : 0,
        amount: totalDays ? round2((calc.total * x.days) / totalDays) : 0,
      })),
    };
  }

  // Stored notifications (bills, payments, requests). Reminders and
  // announcements are derived in GET /notifications.
  function notify(db, tenantId, type, message, date = todayISO()) {
    db.notifications = db.notifications || [];
    db.notifications.push({ id: nextId(db.notifications), tenantId, type, message, date });
  }

  function generateRentBills(db, period, dueDate, when = todayISO()) {
    let created = 0;
    db.tenants
      .filter((t) => t.status === "active" && !t.moveOut && t.room)
      .forEach((t) => {
        const exists = db.bills.some((b) => b.type === "rent" && b.tenantId === t.id && b.period === period);
        if (exists) return;
        const room = db.rooms.find((r) => r.number === t.room);
        db.bills.push({
          id: nextId(db.bills), type: "rent", tenantId: t.id, room: t.room, period,
          baseAmount: room ? room.rate : 0, charges: [], dueDate, createdAt: when,
        });
        notify(db, t.id, "Bill", `Your rental bill for ${periodLabel(period)} is ready: ${peso(room ? room.rate : 0)}, due ${formatDate(dueDate)}.`, when);
        created++;
      });
    return created;
  }

  function createReading(db, data) {
    const reading = {
      id: nextId(db.readings),
      room: data.room, period: data.period, dueDate: data.dueDate,
      waterPrev: +data.waterPrev, waterCurr: +data.waterCurr, waterRate: +data.waterRate,
      elecPrev: +data.elecPrev, elecCurr: +data.elecCurr, elecRate: +data.elecRate,
      createdAt: data.createdAt || todayISO(),
    };
    db.readings.push(reading);
    allocate(db, reading).shares.forEach((s) => {
      db.bills.push({
        id: nextId(db.bills), type: "utility", tenantId: s.tenantId, room: reading.room, period: reading.period,
        baseAmount: s.amount, charges: [], dueDate: reading.dueDate, readingId: reading.id,
        days: s.days, createdAt: reading.createdAt,
      });
      notify(db, s.tenantId, "Bill", `Your utility bill for ${periodLabel(reading.period)} (Room ${reading.room}) is ready: ${peso(s.amount)} for ${s.days} occupancy days.`, reading.createdAt);
    });
    return reading;
  }

  function addPayment(db, p) {
    const payment = { id: nextId(db.payments), createdAt: todayISO(), remarks: "", ...p };
    db.payments.push(payment);
    return payment;
  }

  /* ---------- Starting data (sample demo) ---------- */
  // Sample boarding house with rooms, tenants, bills, payments,
  // agreements, deposits, visitors, requests and announcements.
  // Dates are relative to today so the demo always looks current.
  function buildSeed() {
    const db = {
      rooms: [], tenants: [], visitors: [],
      bills: [], readings: [], payments: [], agreements: [], deposits: [],
      requests: [], announcements: [], notifications: [],
    };
    const T = todayISO();
    const P0 = currentPeriod();                       // this month
    const P1 = addMonths(`${P0}-01`, -1).slice(0, 7); // last month
    const P2 = addMonths(`${P0}-01`, -2).slice(0, 7); // two months ago
    const ago = (n) => addDays(T, -n);
    const due = (period) => `${period}-10`;
    const endOf = (period) => periodRange(period).end;

    // Rooms
    [
      ["101", "Shared", 4, 2500, "1st floor", "Four-bed shared room near the stairs, with study tables and a ceiling fan."],
      ["102", "Shared", 4, 2500, "1st floor", "Four-bed shared room facing the street, with two windows."],
      ["103", "Exclusive", 1, 5500, "1st floor", "Single room with its own bathroom and air conditioning."],
      ["201", "Shared", 3, 3000, "2nd floor", "Three-bed shared room with a balcony."],
      ["202", "Shared", 2, 3500, "2nd floor", "Two-bed shared room with a cabinet for each tenant."],
      ["203", "Exclusive", 1, 6000, "2nd floor", "Corner single room with its own bathroom, air conditioning and a small kitchenette."],
      ["301", "Shared", 4, 2500, "3rd floor", "Four-bed shared room beside the roof deck."],
      ["302", "Exclusive", 1, 5500, "3rd floor", "Single room with its own bathroom."],
    ].forEach(([number, type, capacity, rate, floor, description], i) =>
      db.rooms.push({ id: i + 1, number, type, capacity, rate, floor, description }));

    // Tenants: [first, last, sex, birth year, room, moved in (days ago), moved out (days ago) or null]
    const p1Mid = `${P1}-15`, p1Late = `${P1}-18`;
    const people = [
      ["Maria", "Santos", "Female", 2003, "101", 420, null, "Brgy. San Isidro, Lucena City, Quezon"],
      ["Angela", "Reyes", "Female", 2004, "101", 300, null, "Poblacion, Tanauan City, Batangas"],
      ["Kristine", "Dela Cruz", "Female", 2002, "101", 190, null, "Brgy. Mabini, Calamba City, Laguna"],
      ["Joshua", "Garcia", "Male", 2003, "102", 380, null, "Brgy. Malinta, Valenzuela City"],
      ["Mark Anthony", "Villanueva", "Male", 2001, "102", 250, null, "Brgy. Sto. Niño, Marikina City"],
      ["Paolo", "Mendoza", "Male", 2004, "102", 160, null, "Brgy. Bagong Silang, Caloocan City"],
      ["Patricia", "Ramos", "Female", 1998, "103", 335, null, "Brgy. Poblacion, Malolos City, Bulacan"],
      ["John Carlo", "Bautista", "Male", 2002, "201", 400, null, "Brgy. Sampaloc, Dasmariñas City, Cavite"],
      ["Rhea Mae", "Aquino", "Female", 2003, "201", 210, null, "Brgy. Salinas, Bacoor City, Cavite"],
      ["Bea", "Navarro", "Female", 2004, "202", 360, null, "Brgy. Lourdes, Angeles City, Pampanga"],
      ["Camille", "Torres", "Female", 2003, "202", 330, p1Mid, "Brgy. Calvario, Meycauayan City, Bulacan"],
      ["Andrea", "Flores", "Female", 2005, "202", null, null, "Brgy. Poblacion, San Pablo City, Laguna"],
      ["Rafael", "Castillo", "Male", 1996, "203", 280, null, "Brgy. Kapitolyo, Pasig City"],
    ];
    people.forEach(([firstName, lastName, sex, by, room, inAgo, outDate, address], i) => {
      const id = i + 1;
      const moveIn = inAgo === null ? p1Late : ago(inAgo);
      db.tenants.push({
        id, firstName, lastName, sex,
        birthdate: `${by}-${String((i % 12) + 1).padStart(2, "0")}-${String(((i * 7) % 27) + 1).padStart(2, "0")}`,
        contact: `09${String(171234567 + i * 1234567).slice(0, 9)}`,
        email: `${firstName.split(" ")[0]}.${lastName.replace(/\s/g, "")}@gmail.com`.toLowerCase(),
        address,
        emergencyContact: { name: `${["Elena", "Roberto", "Teresita", "Ramon", "Liza"][i % 5]} ${lastName}`, relationship: ["Mother", "Father", "Mother", "Father", "Sister"][i % 5], contact: `09${String(281234560 + i * 2345671).slice(0, 9)}` },
        room, moveIn,
        moveOut: outDate, moveOutReason: outDate ? "Finished the semester and moved back home." : "",
        status: outDate ? "inactive" : "active",
        username: makeUsername(firstName, lastName, id),
      });
    });
    const tenantIn = (t, period) => {
      const { start, end } = periodRange(period);
      return t.moveIn <= end && (!t.moveOut || t.moveOut >= start);
    };

    // Agreements and deposits (one-year contracts)
    db.tenants.forEach((t) => {
      const room = db.rooms.find((r) => r.number === t.room);
      let start = t.moveIn;
      let end = addDays(addMonths(start, 12), -1);
      if (end < T && !t.moveOut) { start = addMonths(start, 12); end = addDays(addMonths(start, 12), -1); } // renewed
      if (t.id === 9) end = addDays(T, 18);  // contract ending soon
      if (t.id === 7) end = addDays(T, 26);
      const a = {
        id: db.agreements.length + 1, tenantId: t.id, room: t.room, rate: room.rate,
        startDate: start, endDate: t.moveOut || end, terminated: !!t.moveOut,
        fileName: `Rental-Agreement-${t.lastName.replace(/\s/g, "")}-${t.room}.pdf`,
        remarks: t.id === 8 ? "Renewed for another year." : "",
      };
      db.agreements.push(a);
      const d = { id: db.deposits.length + 1, tenantId: t.id, agreementId: a.id, advance: room.rate, security: room.rate, deductions: [], refunded: false };
      if (t.moveOut) {
        d.deductions.push({ id: 1, date: t.moveOut, amount: 650, reason: "Replacement of a broken cabinet lock and room cleaning." });
        d.refunded = true;
      }
      db.deposits.push(d);
    });

    // Rental bills for the last six months
    const OLD = [5, 4, 3].map((n) => addMonths(`${P0}-01`, -n).slice(0, 7));
    [...OLD, P2, P1, P0].forEach((period) => {
      db.tenants.filter((t) => tenantIn(t, period)).forEach((t) => {
        const room = db.rooms.find((r) => r.number === t.room);
        const created = `${period}-01`;
        db.bills.push({ id: nextId(db.bills), type: "rent", tenantId: t.id, room: t.room, period, baseAmount: room.rate, charges: [], dueDate: due(period), createdAt: created });
        notify(db, t.id, "Bill", `Your rental bill for ${periodLabel(period)} is ready: ${peso(room.rate)}, due ${formatDate(due(period))}.`, created);
      });
    });
    // Late fee on one overdue bill
    const lateBill = db.bills.find((b) => b.type === "rent" && b.period === P1 && b.tenantId === 6);
    if (lateBill) lateBill.charges.push({ label: "Late payment fee", amount: 150 });

    // Utility readings (water m³ and electricity kWh) for the last two months
    const meter = {
      "101": [[412, 438], [1820, 2015]], "102": [[388, 417], [2240, 2462]], "103": [[140, 149], [3105, 3318]],
      "201": [[275, 296], [1510, 1688]], "202": [[198, 214], [960, 1101]], "203": [[166, 177], [2780, 3012]],
    };
    Object.entries(meter).forEach(([room, [[w0, w1], [e0, e1]]]) => {
      const wStep = w1 - w0, eStep = e1 - e0;
      createReading(db, { room, period: P2, dueDate: `${P1}-05`, waterPrev: w0, waterCurr: w1, waterRate: 35, elecPrev: e0, elecCurr: e1, elecRate: 12.5, createdAt: `${P1}-01` });
      createReading(db, { room, period: P1, dueDate: `${P0}-05`, waterPrev: w1, waterCurr: w1 + Math.round(wStep * 1.08), waterRate: 35, elecPrev: e1, elecCurr: e1 + Math.round(eStep * 1.12), elecRate: 12.5, createdAt: `${P0}-01` });
    });

    // Payments
    const ref = (n) => `10${String(31415926 + n * 7919).padStart(9, "0")}`;
    const pay = (bill, amount, method, date, status = "verified", remarks = "") => {
      const p = addPayment(db, {
        billId: bill.id, tenantId: bill.tenantId, amount, method, date, status,
        reference: method === "Cash" ? `OR-${String(1000 + db.payments.length + 1)}` : ref(db.payments.length + 1),
        remarks, verifiedAt: status === "pending" ? null : date, createdAt: date,
      });
      if (status === "verified") notify(db, bill.tenantId, "Payment", `${method === "Cash" ? "Cash payment" : "Your " + method + " payment"} of ${peso(amount)} was ${method === "Cash" ? "received" : "verified"} for your ${bill.type === "rent" ? "rent" : "utility"} bill (${periodLabel(bill.period)}).`, date);
      return p;
    };
    const total = (b) => round2(b.baseAmount + (b.charges || []).reduce((s, c) => s + c.amount, 0));
    const methodOf = (b) => (b.tenantId % 3 === 0 ? "Cash" : "GCash");

    // Older months: everything paid
    OLD.forEach((period) => db.bills.filter((b) => b.period === period).forEach((b, i) =>
      pay(b, total(b), methodOf(b), addDays(due(period), -((i % 4) + 1)))));
    // Two months ago: everything paid
    db.bills.filter((b) => b.period === P2).forEach((b, i) => pay(b, total(b), methodOf(b), addDays(b.type === "rent" ? due(P2) : `${P1}-05`, -((i % 4) + 1))));
    // Last month: most paid, some partial, some pending verification, one rejected
    db.bills.filter((b) => b.period === P1).forEach((b, i) => {
      const date = addDays(b.type === "rent" ? due(P1) : `${P0}-05`, -((i % 3) + 1));
      if (b.tenantId === 6) return;                                   // overdue with late fee
      if (b.tenantId === 9 && b.type === "rent") { pay(b, 1500, "GCash", date); return; } // partial
      if (b.tenantId === 4 && b.type === "utility") { pay(b, total(b), "GCash", ago(1), "pending"); return; }
      if (b.tenantId === 13 && b.type === "utility") {
        pay(b, total(b), "GCash", ago(6), "rejected", "Reference number not found in the GCash records.");
        pay(b, total(b), "GCash", ago(2), "pending");
        return;
      }
      pay(b, total(b), methodOf(b), date);
    });
    // This month: some paid early, a few awaiting verification, the rest unpaid
    db.bills.filter((b) => b.period === P0).forEach((b) => {
      if ([1, 7, 8, 13].includes(b.tenantId)) pay(b, total(b), methodOf(b), addDays(due(P0), -3) <= T ? addDays(due(P0), -3) : T);
      else if ([2, 10].includes(b.tenantId)) pay(b, total(b), "GCash", T, "pending");
      else if (b.tenantId === 5) pay(b, 1500, "Cash", ago(2));
    });

    // Visitors
    [
      [1, "Elena Santos", "Family visit (mother)", 0, "14:00", "16:30"],
      [8, "Miguel Bautista", "Group study for a thesis", 1, "18:00", "21:00"],
      [7, "LBC rider", "Package delivery", 1, "10:15", "10:25"],
      [10, "Jasmine Cruz", "Group project", 2, "13:00", "17:00"],
      [4, "Roberto Garcia", "Family visit (father), brought groceries", 4, "09:30", "11:00"],
      [13, "Aircon technician", "Air conditioner cleaning for Room 203", 6, "08:00", "10:30"],
      [2, "Liza Reyes", "Family visit (sister)", 9, "15:00", "18:00"],
      [5, "Kevin Lim", "Borrowed a laptop charger", 12, "19:30", "19:50"],
    ].forEach(([tenantId, name, purpose, d, timeIn, timeOut], i) =>
      db.visitors.push({ id: i + 1, tenantId, name, contact: `09${String(391234567 + i * 3456789).slice(0, 9)}`, date: ago(d), timeIn, timeOut, purpose }));

    // Complaints and maintenance requests
    [
      ["Maintenance", 5, "102", "Plumbing", "The faucet in the shared bathroom keeps dripping, even when fully closed.", 3, "Pending", true, []],
      ["Maintenance", 13, "203", "Electrical", "The outlet beside the study table sparks when a charger is plugged in.", 2, "In Progress", false, [[1, "Checked the outlet and turned off the circuit. Electrician scheduled tomorrow."]]],
      ["Complaint", 2, "101", "Noise", "Loud music from the next room after 11 PM on weekdays.", 8, "Resolved", false, [[7, "Talked to the tenants of Room 102 about quiet hours."], [5, "No more reports. Marked as resolved."]]],
      ["Complaint", 10, "202", "Cleanliness", "Shared kitchen sink is always full of unwashed dishes.", 5, "In Progress", true, [[4, "Reminded all tenants about the kitchen rules."]]],
      ["Maintenance", 8, "201", "Furniture", "One of the bed frames is loose and squeaks.", 15, "Resolved", true, [[14, "Tightened the bolts and replaced a missing screw."]]],
      ["Maintenance", 1, "101", "Internet", "Wi-Fi signal is very weak inside the room.", 1, "Pending", false, []],
      ["Complaint", 9, "201", "Security", "The main gate is sometimes left open late at night.", 11, "Resolved", false, [[10, "Installed a self-closing hinge on the gate."]]],
    ].forEach(([type, tenantId, room, category, description, d, status, image, actions], i) =>
      db.requests.push({ id: i + 1, type, tenantId, room, category, description, date: ago(d), status, image, actions: actions.map(([a, text]) => ({ date: ago(a), text })) }));

    // Announcements
    [
      ["Scheduled water interruption", "Maintenance", "Water will be turned off from 9:00 AM to 3:00 PM for cleaning of the water tank. Please store enough water the night before.", 2, addDays(T, 3)],
      [`Rent for ${periodLabel(P0)} is now due`, "Billing", `Rental bills for ${periodLabel(P0)} are now available in your account. Pay in cash to the Administrator or through GCash and upload your proof of payment.`, Math.max(0, daysBetween(`${P0}-01`, T) - 1), due(P0)],
      ["Christmas get-together", "Event", "Join us at the roof deck for a simple Christmas dinner and exchange gift. Bring a gift worth at least ₱200.", 5, addDays(T, 4)],
      ["Reminder on quiet hours", "House rules", "Quiet hours are from 10:00 PM to 6:00 AM. Please keep music and calls at a low volume so everyone can rest and study.", 9, ""],
      ["New Wi-Fi password", "General", "The Wi-Fi password has been changed. Ask the Administrator for the new password.", 20, ""],
    ].forEach(([title, category, body, d, eventDate], i) =>
      db.announcements.push({ id: i + 1, title, category, body, eventDate, date: ago(d) }));

    // Request status notifications
    db.requests.filter((r) => r.actions.length).forEach((r) => {
      const last = r.actions[r.actions.length - 1];
      notify(db, r.tenantId, "Request", `Your ${r.category.toLowerCase()} ${r.type === "Complaint" ? "complaint" : "request"} is now ${r.status}: ${last.text}`, last.date);
    });

    return db;
  }

  const load = () => {
    try { ["be_mock_db_v6", "be_mock_db_v5", "be_mock_db_v4"].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    const seed = buildSeed();
    save(seed);
    return seed;
  };
  const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));

  function makeUsername(first, last, id) {
    return (first[0] + last).toLowerCase().replace(/[^a-z]/g, "") + String(id).padStart(2, "0");
  }
  function makeTempPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    return "BE-" + Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  }

  /* ---------- Views with joined data ---------- */
  const tenantView = (db, t) => ({ ...t, name: fullName(t) });
  const visitorView = (db, v) => {
    const t = db.tenants.find((x) => x.id === Number(v.tenantId));
    return { ...v, tenantName: fullName(t), room: t ? t.room : "—" };
  };
  const paymentView = (db, p) => {
    const bill = db.bills.find((b) => b.id === p.billId);
    return { ...p, tenantName: fullName(db.tenants.find((t) => t.id === p.tenantId)), bill: bill ? billView(db, bill) : null };
  };
  const agreementView = (db, a) => {
    let status = "Active";
    const today = todayISO();
    if (a.terminated || a.endDate < today) status = "Ended";
    else if (a.endDate <= addDays(today, CONTRACT_REMINDER_DAYS)) status = "Expiring";
    const t = db.tenants.find((x) => x.id === a.tenantId);
    const months = Math.max(1, Math.round(daysBetween(a.startDate, a.endDate) / 30.4));
    return { ...a, status, months, tenantName: fullName(t) };
  };
  const depositView = (db, d) => {
    const deducted = d.deductions.reduce((s, x) => s + x.amount, 0);
    const t = db.tenants.find((x) => x.id === d.tenantId);
    const a = db.agreements.find((x) => x.id === d.agreementId);
    return { ...d, deducted, remaining: Math.max(d.security - deducted, 0), tenantName: fullName(t), room: t ? t.room : "—", agreementStatus: a ? agreementView(db, a).status : "—" };
  };

  /* ---------- Router ---------- */
  const routes = [];
  const on = (method, pattern, fn) => routes.push({ method, re: new RegExp("^" + pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$"), fn });

  // Auth
  on("POST", "/auth/login", (db, p, q, body) => {
    if (body.username === "admin" && body.password === "admin123")
      return { token: "mock-token", user: { name: "Administrator", role: "admin" } };
    throw new Error("That username and password don’t match. Check them and try again.");
  });

  // Dashboard
  on("GET", "/dashboard", (db, p, q) => {
    const period = q.get("period") || currentPeriod();
    const rooms = db.rooms.map((r) => roomView(db, r));
    const bills = db.bills.map((b) => billView(db, b));
    const periodBills = bills.filter((b) => b.period === period);
    const recentPayments = db.payments.slice(-5).reverse().map((x) => {
      const pv = paymentView(db, x);
      return { name: pv.tenantName, text: `${pv.bill ? (pv.bill.type === "rent" ? "Rent" : "Utility") + " for " + periodLabel(pv.bill.period) + ", " : ""}${x.method === "Cash" ? "cash" : "via " + x.method}`, amount: x.amount, status: x.status, href: `payment-details.html?id=${x.id}` };
    });
    return {
      stats: {
        tenants: db.tenants.filter((t) => t.status === "active" && !t.moveOut).length,
        availableRooms: rooms.filter((r) => r.status !== "Full").length,
        unpaidBills: bills.filter((b) => b.balance > 0).length,
        pendingPayments: db.payments.filter((x) => x.status === "pending").length,
        openRequests: db.requests.filter((r) => r.status !== "Resolved").length,
      },
      occupancy: {
        full: rooms.filter((r) => r.status === "Full").length,
        partial: rooms.filter((r) => r.status === "Available").length,
        vacant: rooms.filter((r) => r.status === "Vacant").length,
        total: rooms.length,
      },
      billing: {
        billed: periodBills.reduce((s, b) => s + b.amount, 0),
        collected: periodBills.reduce((s, b) => s + b.paid, 0),
        outstanding: periodBills.reduce((s, b) => s + b.balance, 0),
      },
      activity: recentPayments,
      agreements: {
        active: db.agreements.map((a) => agreementView(db, a)).filter((a) => a.status !== "Ended").length,
        expiring: db.agreements.map((a) => agreementView(db, a)).filter((a) => a.status === "Expiring")
          .map((a) => ({ id: a.id, tenantName: a.tenantName, room: a.room, endDate: a.endDate })),
        depositsHeld: db.deposits.map((d) => depositView(db, d)).filter((d) => !d.refunded && d.agreementStatus !== "Ended")
          .reduce((s, d) => s + d.remaining + d.advance, 0),
      },
    };
  });

  // Tenants
  on("GET", "/tenants", (db, p, q) => {
    const status = q.get("status") || "active";
    return db.tenants.filter((t) => status === "all" || t.status === status).map((t) => tenantView(db, t));
  });
  on("GET", "/tenants/:id", (db, p) => {
    const t = db.tenants.find((x) => x.id === +p.id);
    if (!t) throw new Error("Tenant not found.");
    return tenantView(db, t);
  });
  on("POST", "/tenants", (db, p, q, body) => {
    const room = db.rooms.find((r) => r.number === body.room);
    if (room && occupants(db, room.number).length >= room.capacity) throw new Error(`Room ${room.number} is already full.`);
    const id = nextId(db.tenants);
    const tenant = { id, ...body, moveOut: null, status: "active", username: makeUsername(body.firstName, body.lastName, id) };
    db.tenants.push(tenant);
    return { tenant, account: { username: tenant.username, tempPassword: makeTempPassword() } };
  });
  on("PUT", "/tenants/:id", (db, p, q, body) => {
    const t = db.tenants.find((x) => x.id === +p.id);
    if (!t) throw new Error("Tenant not found.");
    if (body.status === "active" && t.moveOut) throw new Error("This tenant has moved out. Register them again to start a new stay.");
    Object.assign(t, body);
    return tenantView(db, t);
  });
  on("GET", "/tenants/:id/profile", (db, p) => {
    const t = db.tenants.find((x) => x.id === +p.id);
    if (!t) throw new Error("Tenant not found.");
    const agreements = db.agreements.filter((a) => a.tenantId === t.id).map((a) => agreementView(db, a)).sort((a, b) => b.startDate.localeCompare(a.startDate));
    const deposit = db.deposits.find((d) => d.tenantId === t.id);
    return {
      tenant: { ...tenantView(db, t), stays: staysOf(t) },
      bills: db.bills.filter((b) => b.tenantId === t.id).map((b) => billView(db, b)).sort((a, b) => b.period.localeCompare(a.period) || a.type.localeCompare(b.type)),
      payments: db.payments.filter((x) => x.tenantId === t.id).map((x) => paymentView(db, x)).sort((a, b) => b.date.localeCompare(a.date)),
      visitors: db.visitors.filter((v) => v.tenantId === t.id).map((v) => visitorView(db, v)).sort((a, b) => (b.date + b.timeIn).localeCompare(a.date + a.timeIn)),
      agreement: agreements[0] || null,
      deposit: deposit ? depositView(db, deposit) : null,
      requests: db.requests.filter((r) => r.tenantId === t.id).map((r) => ({ ...r })).sort((a, b) => b.date.localeCompare(a.date)),
    };
  });
  // Rooms
  on("GET", "/rooms", (db) => db.rooms.map((r) => roomView(db, r)));
  on("GET", "/rooms/:id", (db, p) => {
    const r = db.rooms.find((x) => x.id === +p.id);
    if (!r) throw new Error("Room not found.");
    const history = [];
    db.tenants.forEach((t) => staysOf(t).filter((st) => st.room === r.number).forEach((st) =>
      history.push({ id: t.id, name: fullName(t), moveIn: st.from, moveOut: st.to, current: !!st.current && t.status === "active" })
    ));
    history.sort((a, b) => b.moveIn.localeCompare(a.moveIn));
    return { ...roomView(db, r), history };
  });
  on("POST", "/rooms", (db, p, q, body) => {
    if (db.rooms.some((r) => r.number === body.number)) throw new Error(`Room ${body.number} already exists.`);
    const room = { id: nextId(db.rooms), number: body.number, type: body.type, capacity: +body.capacity, rate: +body.rate, floor: body.floor || "", description: body.description || "" };
    db.rooms.push(room);
    return roomView(db, room);
  });
  on("PUT", "/rooms/:id", (db, p, q, body) => {
    const r = db.rooms.find((x) => x.id === +p.id);
    if (!r) throw new Error("Room not found.");
    const occ = occupants(db, r.number).length;
    if (+body.capacity < occ) throw new Error(`Capacity cannot be lower than current occupants (${occ}).`);
    Object.assign(r, { type: body.type, capacity: +body.capacity, rate: +body.rate, floor: body.floor, description: body.description });
    return roomView(db, r);
  });
  on("POST", "/rooms/:id/move-out", (db, p, q, body) => {
    const t = db.tenants.find((x) => x.id === +body.tenantId);
    if (!t) throw new Error("Tenant not found.");
    if (body.moveOut < t.moveIn) throw new Error("Move-out date cannot be earlier than the move-in date.");
    t.moveOut = body.moveOut;
    t.moveOutReason = body.reason || "";
    t.status = "inactive";
    const a = db.agreements.find((x) => x.tenantId === t.id && !x.terminated);
    if (a) { a.terminated = true; a.endDate = body.moveOut; }
    return { ok: true };
  });

  // Visitors
  on("GET", "/visitors", (db) => [...db.visitors].sort((a, b) => (b.date + b.timeIn).localeCompare(a.date + a.timeIn)).map((v) => visitorView(db, v)));
  on("GET", "/visitors/:id", (db, p) => {
    const v = db.visitors.find((x) => x.id === +p.id);
    if (!v) throw new Error("Visitor record not found.");
    return visitorView(db, v);
  });
  on("POST", "/visitors", (db, p, q, body) => {
    const v = { id: nextId(db.visitors), ...body, tenantId: +body.tenantId };
    db.visitors.push(v);
    return visitorView(db, v);
  });
  on("PUT", "/visitors/:id", (db, p, q, body) => {
    const v = db.visitors.find((x) => x.id === +p.id);
    if (!v) throw new Error("Visitor record not found.");
    ["name", "contact", "date", "timeIn", "timeOut", "purpose"].forEach((k) => { if (k in body) v[k] = body[k]; });
    return visitorView(db, v);
  });

  // Bills
  on("GET", "/bills", (db, p, q) => {
    let list = db.bills.map((b) => billView(db, b));
    if (q.get("type")) list = list.filter((b) => b.type === q.get("type"));
    if (q.get("period")) list = list.filter((b) => b.period === q.get("period"));
    if (q.get("status")) list = list.filter((b) => b.status === q.get("status"));
    return list.sort((a, b) => b.period.localeCompare(a.period) || a.room.localeCompare(b.room));
  });
  on("GET", "/bills/:id", (db, p) => {
    const b = db.bills.find((x) => x.id === +p.id);
    if (!b) throw new Error("Bill not found.");
    const view = billView(db, b);
    view.payments = db.payments.filter((x) => x.billId === b.id).map((x) => ({ ...x })).reverse();
    if (b.readingId) {
      const r = db.readings.find((x) => x.id === b.readingId);
      view.reading = { ...r, ...computeUtility(r) };
      const alloc = allocate(db, r);
      view.totalDays = alloc.totalDays;
    }
    return view;
  });
  on("POST", "/bills/generate", (db, p, q, body) => {
    const created = generateRentBills(db, body.period, body.dueDate);
    if (!created) throw new Error(`Rental bills for ${periodLabel(body.period)} were already generated.`);
    return { created };
  });
  on("POST", "/bills/:id/charges", (db, p, q, body) => {
    const b = db.bills.find((x) => x.id === +p.id);
    b.charges = b.charges || [];
    b.charges.push({ label: body.label, amount: +body.amount });
    return billView(db, b);
  });

  // Utility readings
  on("GET", "/readings", (db, p, q) => {
    let list = db.readings;
    if (q.get("period")) list = list.filter((r) => r.period === q.get("period"));
    return list.map((r) => ({ ...r, ...computeUtility(r) })).sort((a, b) => b.period.localeCompare(a.period) || a.room.localeCompare(b.room));
  });
  on("GET", "/readings/:id", (db, p) => {
    const r = db.readings.find((x) => x.id === +p.id);
    if (!r) throw new Error("Reading not found.");
    const room = db.rooms.find((x) => x.number === r.room);
    return { ...r, roomType: room ? room.type : "", periodDays: periodRange(r.period).days, ...allocate(db, r) };
  });
  on("POST", "/readings", (db, p, q, body) => {
    if (db.readings.some((r) => r.room === body.room && r.period === body.period)) throw new Error(`Consumption for Room ${body.room} (${periodLabel(body.period)}) was already recorded.`);
    if (+body.waterCurr < +body.waterPrev || +body.elecCurr < +body.elecPrev) throw new Error("Current reading cannot be lower than the previous reading.");
    const r = createReading(db, body);
    const alloc = allocate(db, r);
    if (!alloc.shares.length) throw new Error("No tenants occupied this room during the billing period.");
    return { id: r.id };
  });

  // Payments
  on("GET", "/payments", (db, p, q) => {
    let list = db.payments.map((x) => paymentView(db, x));
    if (q.get("status")) list = list.filter((x) => x.status === q.get("status"));
    return list.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  });
  on("GET", "/payments/:id", (db, p) => {
    const x = db.payments.find((y) => y.id === +p.id);
    if (!x) throw new Error("Payment not found.");
    return paymentView(db, x);
  });
  on("POST", "/payments", (db, p, q, body) => {
    const b = db.bills.find((x) => x.id === +body.billId);
    if (!b) throw new Error("Bill not found.");
    const view = billView(db, b);
    if (+body.amount <= 0) throw new Error("Amount must be greater than zero.");
    if (+body.amount > view.balance) throw new Error(`Amount exceeds the outstanding balance (${peso(view.balance)}).`);
    const pay = addPayment(db, { billId: b.id, tenantId: b.tenantId, amount: +body.amount, method: "Cash", date: body.date, status: "verified", reference: body.reference || "", remarks: body.remarks || "", verifiedAt: todayISO() });
    notify(db, b.tenantId, "Payment", `Cash payment of ${peso(body.amount)} received for your ${b.type === "rent" ? "rent" : "utility"} bill (${periodLabel(b.period)}).`);
    return paymentView(db, pay);
  });
  on("POST", "/payments/:id/verify", (db, p, q, body) => {
    const x = db.payments.find((y) => y.id === +p.id);
    if (!x) throw new Error("Payment not found.");
    if (x.status !== "pending") throw new Error("This payment was already reviewed.");
    x.status = body.decision === "confirm" ? "verified" : "rejected";
    x.remarks = body.remarks || "";
    x.verifiedAt = todayISO();
    notify(db, x.tenantId, "Payment", x.status === "verified"
      ? `Your ${x.method} payment of ${peso(x.amount)} was verified.`
      : `Your ${x.method} payment of ${peso(x.amount)} was rejected. ${x.remarks}`);
    return paymentView(db, x);
  });

  // Agreements
  on("GET", "/agreements", (db) => db.agreements.map((a) => agreementView(db, a)).sort((a, b) => a.endDate.localeCompare(b.endDate)));
  on("GET", "/agreements/:id", (db, p) => {
    const a = db.agreements.find((x) => x.id === +p.id);
    if (!a) throw new Error("Agreement not found.");
    const d = db.deposits.find((x) => x.agreementId === a.id);
    return { ...agreementView(db, a), deposit: d ? depositView(db, d) : null };
  });
  on("POST", "/agreements", (db, p, q, body) => {
    if (body.endDate <= body.startDate) throw new Error("End date must be after the start date.");
    const t = db.tenants.find((x) => x.id === +body.tenantId);
    const a = { id: nextId(db.agreements), tenantId: +body.tenantId, room: t ? t.room : "", rate: +body.rate, startDate: body.startDate, endDate: body.endDate, terminated: false, fileName: body.fileName || "", remarks: body.remarks || "" };
    db.agreements.push(a);
    if (+body.advance || +body.security) {
      db.deposits.push({ id: nextId(db.deposits), tenantId: a.tenantId, agreementId: a.id, advance: +body.advance || 0, security: +body.security || 0, deductions: [], refunded: false });
    }
    return agreementView(db, a);
  });
  on("PUT", "/agreements/:id", (db, p, q, body) => {
    const a = db.agreements.find((x) => x.id === +p.id);
    if (!a) throw new Error("Agreement not found.");
    if (body.endDate <= body.startDate) throw new Error("End date must be after the start date.");
    Object.assign(a, { rate: +body.rate, startDate: body.startDate, endDate: body.endDate, remarks: body.remarks, ...(body.fileName ? { fileName: body.fileName } : {}) });
    return agreementView(db, a);
  });
  on("DELETE", "/agreements/:id", (db, p) => {
    db.agreements = db.agreements.filter((x) => x.id !== +p.id);
    return { ok: true };
  });

  // Deposits
  on("GET", "/deposits", (db) => db.deposits.map((d) => depositView(db, d)));
  on("GET", "/deposits/:id", (db, p) => {
    const d = db.deposits.find((x) => x.id === +p.id);
    if (!d) throw new Error("Deposit record not found.");
    return depositView(db, d);
  });
  on("PUT", "/deposits/:id", (db, p, q, body) => {
    const d = db.deposits.find((x) => x.id === +p.id);
    Object.assign(d, { advance: +body.advance, security: +body.security });
    return depositView(db, d);
  });
  on("POST", "/deposits/:id/deductions", (db, p, q, body) => {
    const d = db.deposits.find((x) => x.id === +p.id);
    const view = depositView(db, d);
    if (+body.amount <= 0) throw new Error("Amount must be greater than zero.");
    if (+body.amount > view.remaining) throw new Error(`Deduction exceeds the remaining deposit (${peso(view.remaining)}).`);
    d.deductions.push({ id: nextId(d.deductions), date: body.date, amount: +body.amount, reason: body.reason });
    return depositView(db, d);
  });

  // Requests
  const requestView = (db, r) => {
    const t = db.tenants.find((x) => x.id === r.tenantId);
    return { ...r, tenantName: fullName(t), contact: t ? t.contact : "—" };
  };
  on("GET", "/requests", (db, p, q) => {
    let list = db.requests.map((r) => requestView(db, r));
    if (q.get("type")) list = list.filter((r) => r.type === q.get("type"));
    if (q.get("status")) list = list.filter((r) => r.status === q.get("status"));
    return list.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  });
  on("GET", "/requests/:id", (db, p) => {
    const r = db.requests.find((x) => x.id === +p.id);
    if (!r) throw new Error("Request not found.");
    return requestView(db, r);
  });
  on("PUT", "/requests/:id", (db, p, q, body) => {
    const r = db.requests.find((x) => x.id === +p.id);
    if (!r) throw new Error("Request not found.");
    r.status = body.status;
    if (body.action) r.actions.push({ date: todayISO(), text: body.action });
    notify(db, r.tenantId, "Request", `Your ${r.category.toLowerCase()} ${r.type === "Complaint" ? "complaint" : "request"} is now ${r.status}${body.action ? ": " + body.action : "."}`);
    return requestView(db, r);
  });

  // Announcements
  const byNewest = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;
  on("GET", "/announcements", (db) => [...db.announcements].sort(byNewest));
  on("GET", "/announcements/:id", (db, p) => {
    const a = db.announcements.find((x) => x.id === +p.id);
    if (!a) throw new Error("Announcement not found.");
    return { ...a };
  });
  on("POST", "/announcements", (db, p, q, body) => {
    const a = { id: nextId(db.announcements), title: body.title, category: body.category, body: body.body, eventDate: body.eventDate || "", date: todayISO() };
    db.announcements.push(a);
    return a;
  });
  on("PUT", "/announcements/:id", (db, p, q, body) => {
    const a = db.announcements.find((x) => x.id === +p.id);
    if (!a) throw new Error("Announcement not found.");
    Object.assign(a, { title: body.title, category: body.category, body: body.body, eventDate: body.eventDate || "" });
    return { ...a };
  });
  on("DELETE", "/announcements/:id", (db, p) => {
    db.announcements = db.announcements.filter((x) => x.id !== +p.id);
    return { ok: true };
  });

  // Notifications (stored + derived reminders)
  on("GET", "/notifications", (db, p, q) => {
    const today = todayISO();
    const active = db.tenants.filter((t) => t.status === "active" && !t.moveOut);
    const list = (db.notifications || []).map((n) => ({ ...n }));
    let k = 100000;

    // Payment reminder: 3 days before the due date for bills with a balance
    db.bills.map((b) => billView(db, b)).filter((b) => b.balance > 0).forEach((b) => {
      const when = addDays(b.dueDate, -PAYMENT_REMINDER_DAYS);
      if (when <= today) list.push({ id: k++, tenantId: b.tenantId, type: "Reminder", message: `Reminder: your ${b.type === "rent" ? "rent" : "utility"} bill of ${peso(b.balance)} is due on ${formatDate(b.dueDate)}.`, date: when });
    });
    // Contract expiration reminder
    db.agreements.map((a) => agreementView(db, a)).filter((a) => a.status === "Expiring").forEach((a) => {
      list.push({ id: k++, tenantId: a.tenantId, type: "Contract", message: `Your rental agreement for Room ${a.room} ends on ${formatDate(a.endDate)}.`, date: addDays(a.endDate, -CONTRACT_REMINDER_DAYS) });
    });
    // Announcements go to all active tenants
    db.announcements.forEach((a) => {
      active.forEach((t) =>
        list.push({ id: k++, tenantId: t.id, type: "Announcement", message: `New announcement: ${a.title}`, date: a.date })
      );
    });

    let out = list
      .filter((n) => n.date <= today)
      .map((n) => ({ ...n, tenantName: fullName(db.tenants.find((t) => t.id === n.tenantId)), status: n.date < addDays(today, -2) ? "Read" : "Unread" }));
    if (q.get("type")) out = out.filter((n) => n.type === q.get("type"));
    if (q.get("status")) out = out.filter((n) => n.status === q.get("status"));
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  });


  // Reports overview (dashboard-style)
  on("GET", "/reports/overview", (db, p, q) => {
    const period = q.get("period") || currentPeriod();
    const bills = db.bills.map((b) => billView(db, b));
    const rooms = db.rooms.map((r) => roomView(db, r));
    const months = [];
    for (let i = 5; i >= 0; i--) months.push(addMonths(`${period}-01`, -i).slice(0, 7));
    const pb = bills.filter((b) => b.period === period);
    return {
      period,
      kpis: {
        tenants: db.tenants.filter((t) => t.status === "active" && !t.moveOut).length,
        occupiedRooms: rooms.filter((r) => r.status !== "Vacant").length,
        totalRooms: rooms.length,
        billed: pb.reduce((s, b) => s + b.amount, 0),
        collected: pb.reduce((s, b) => s + b.paid, 0),
        outstanding: bills.reduce((s, b) => s + b.balance, 0),
        openRequests: db.requests.filter((r) => r.status !== "Resolved").length,
      },
      collections: months.map((m) => {
        const list = bills.filter((b) => b.period === m);
        return { period: m, billed: round2(list.reduce((s, b) => s + b.amount, 0)), collected: round2(list.reduce((s, b) => s + b.paid, 0)) };
      }),
      occupancy: {
        full: rooms.filter((r) => r.status === "Full").length,
        partial: rooms.filter((r) => r.status === "Available").length,
        vacant: rooms.filter((r) => r.status === "Vacant").length,
      },
      requests: ["Pending", "In Progress", "Resolved"].map((s) => ({ status: s, count: db.requests.filter((r) => r.status === s).length })),
    };
  });

  // Reports
  on("GET", "/reports", (db, p, q) => {
    const type = q.get("type");
    const period = q.get("period") || currentPeriod();
    const from = q.get("from") || "0000-01-01";
    const to = q.get("to") || "9999-12-31";
    const inRange = (d) => d >= from && d <= to;
    const rangeLabel = q.get("from") || q.get("to") ? `${q.get("from") ? formatDate(from) : "start"} to ${q.get("to") ? formatDate(to) : "today"}` : "all dates";
    const bills = db.bills.map((b) => billView(db, b));
    switch (type) {
      case "tenants": {
        const rows = db.tenants.map((t) => [fullName(t), t.room || "—", t.contact, formatDate(t.moveIn), t.moveOut ? formatDate(t.moveOut) : "—", t.status === "active" ? "Active" : "Inactive"]);
        return { title: "Tenant report", columns: ["Tenant", "Room", "Contact number", "Move-in date", "Move-out date", "Account status"], rows, summary: [["Active tenants", db.tenants.filter((t) => t.status === "active").length], ["Inactive tenants", db.tenants.filter((t) => t.status !== "active").length]] };
      }
      case "occupancy": {
        const rooms = db.rooms.map((r) => roomView(db, r));
        const rows = rooms.map((r) => [`Room ${r.number}`, r.type, peso(r.rate), r.capacity, r.occupants, r.status]);
        return { title: "Room occupancy report", columns: ["Room", "Room type", "Rental rate", "Maximum occupancy", "Current occupants", "Room availability"], rows, summary: [["Total rooms", rooms.length], ["Full", rooms.filter((r) => r.status === "Full").length], ["Available", rooms.filter((r) => r.status === "Available").length], ["Vacant", rooms.filter((r) => r.status === "Vacant").length]] };
      }
      case "billing": {
        const list = bills.filter((b) => (q.get("from") || q.get("to") ? inRange(`${b.period}-01`) || inRange(periodRange(b.period).end) : b.period === period));
        const rows = list.map((b) => [b.tenantName, `Room ${b.room}`, periodLabel(b.period), b.type === "rent" ? "Rental" : "Utility", peso(b.amount), peso(b.paid), peso(b.balance), b.status]);
        return { title: `Rental and utility billing report, ${q.get("from") || q.get("to") ? rangeLabel : periodLabel(period)}`, columns: ["Tenant", "Room", "Billing period", "Bill type", "Amount due", "Amount paid", "Outstanding balance", "Payment status"], rows, summary: [["Total amount due", peso(list.reduce((s, b) => s + b.amount, 0))], ["Total collected", peso(list.reduce((s, b) => s + b.paid, 0))], ["Outstanding balance", peso(list.reduce((s, b) => s + b.balance, 0))]] };
      }
      case "payments": {
        const list = db.payments.filter((x) => x.status === "verified" && (q.get("from") || q.get("to") ? inRange(x.date) : x.date.startsWith(period))).map((x) => paymentView(db, x));
        const rows = list.map((x) => [formatDate(x.date), x.tenantName, x.bill ? (x.bill.type === "rent" ? "Rental bill" : "Utility bill") + ", " + periodLabel(x.bill.period) : "—", x.method, x.reference || "—", peso(x.amount)]);
        return { title: `Payment report, ${q.get("from") || q.get("to") ? rangeLabel : periodLabel(period)}`, columns: ["Payment date", "Tenant", "Bill", "Payment method", "Reference number", "Amount paid"], rows, summary: [["Confirmed payments", list.length], ["Total collected", peso(list.reduce((s, x) => s + x.amount, 0))]] };
      }
      case "balances": {
        const map = {};
        bills.filter((b) => b.balance > 0).forEach((b) => {
          map[b.tenantId] = map[b.tenantId] || { name: b.tenantName, room: b.room, count: 0, total: 0 };
          map[b.tenantId].count++; map[b.tenantId].total += b.balance;
        });
        const rows = Object.values(map).sort((a, b) => b.total - a.total).map((x) => [x.name, `Room ${x.room}`, x.count, peso(x.total)]);
        return { title: "Outstanding balance report", columns: ["Tenant", "Room", "Unpaid bills", "Outstanding balance"], rows, summary: [["Tenants with outstanding balance", rows.length], ["Total outstanding balance", peso(Object.values(map).reduce((s, x) => s + x.total, 0))]] };
      }
      case "requests": {
        const reqs = db.requests.filter((r) => inRange(r.date));
        const rows = reqs.map((r) => [formatDate(r.date), fullName(db.tenants.find((t) => t.id === r.tenantId)), `Room ${r.room}`, r.type, r.category, r.status]);
        return { title: `Complaint and maintenance request report, ${rangeLabel}`, columns: ["Submission date", "Tenant", "Room", "Request type", "Concern category", "Request status"], rows, summary: ["Pending", "In Progress", "Resolved"].map((s) => [s, reqs.filter((r) => r.status === s).length]) };
      }
      default: throw new Error("Unknown report type.");
    }
  });

  /* ---------- Dispatcher ---------- */
  function handle(path, method, body = {}) {
    const [route, query] = path.split("?");
    const q = new URLSearchParams(query);
    for (const r of routes) {
      if (r.method !== method) continue;
      const m = route.match(r.re);
      if (!m) continue;
      const db = load();
      try {
        const result = r.fn(db, m.groups || {}, q, body || {});
        if (method !== "GET") save(db);
        return delay(result, method === "GET" ? 200 : 450);
      } catch (err) {
        return fail(err.message);
      }
    }
    return fail(`No mock route for ${method} ${route}`);
  }

  return { handle, reset: () => localStorage.removeItem(KEY) };
})();
