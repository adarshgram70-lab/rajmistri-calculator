
// Firebase Google Login - Popup Version

const firebaseConfig = {
  apiKey: "AIzaSyAUYIhshblrRUSF1f7Xfrzu_VEFsfRp_kg",
  authDomain: "rajmistri-calculator.firebaseapp.com",
  projectId: "rajmistri-calculator",
  storageBucket: "rajmistri-calculator.firebasestorage.app",
  messagingSenderId: "729197870039",
  appId: "1:729197870039:web:2682947758cfd3afd9a992",
  measurementId: "G-VQJGNSZ632"
};

let auth = null;
let firebaseReady = false;
let firebaseApi = null;
let firebaseInitPromise = null;

const $ = id => document.getElementById(id);

const sections = [
  "ফুটিং", "পিলার", "গ্রেড বিম", "ছাদ বিম",
  "ছাদ ঢালাই", "ইটের গাঁথুনি", "প্লাস্টার",
  "সিঁড়ি", "লিন্টার"
];

let page = sections[0];
let user = null;

async function initFirebase() {
  if (firebaseReady) return;
  if (firebaseInitPromise) return firebaseInitPromise;

  firebaseInitPromise = (async () => {
    if (!navigator.onLine) throw new Error("ইন্টারনেট চালু করুন");

    const [appMod, authMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js")
    ]);

    const fb = appMod.initializeApp(firebaseConfig);
    auth = authMod.getAuth(fb);

    firebaseApi = {
      GoogleAuthProvider: authMod.GoogleAuthProvider,
      signInWithPopup: authMod.signInWithPopup,
      signOut: authMod.signOut,
      onAuthStateChanged: authMod.onAuthStateChanged
    };

    firebaseReady = true;

    firebaseApi.onAuthStateChanged(auth, u => {
      user = u;
      if (u) {
        showApp();
      } else {
        showAuth();
      }
    });
  })();

  try {
    await firebaseInitPromise;
  } catch (e) {
    firebaseInitPromise = null;
    throw e;
  }
}

function showApp() {
  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("logout").classList.remove("hidden");
  $("welcome").textContent =
    `স্বাগতম, ${user?.displayName || "ব্যবহারকারী"}`;
}

function showAuth() {
  $("auth").classList.remove("hidden");
  $("app").classList.add("hidden");
  $("logout").classList.add("hidden");
}

sections.forEach(name => {
  const b = document.createElement("button");
  b.className = "tile";
  b.textContent = name;
  b.onclick = () => openPage(name);
  $("nav").appendChild(b);
});

initFirebase().catch(e => {
  $("authMsg").textContent =
    "Firebase সংযোগ সমস্যা: " + (e?.message || String(e));
});

$("googleLogin").onclick = async () => {
  try {
    await initFirebase();
    const provider = new firebaseApi.GoogleAuthProvider();
    await firebaseApi.signInWithPopup(auth, provider);
  } catch (e) {
    $("authMsg").textContent =
      "লগইন সমস্যা: " + (e?.message || String(e));
  }
};

$("logout").onclick = () => {
  if (auth && firebaseApi) {
    firebaseApi.signOut(auth).catch(console.error);
  } else {
    showAuth();
  }
};

function openPage(name) {
  page = name;
  $("home").classList.add("hidden");
  $("calc").classList.remove("hidden");
  $("back").classList.remove("hidden");
  $("pageTitle").textContent = name + " হিসাব";
  $("result").classList.add("hidden");
}

$("back").onclick = () => {
  $("calc").classList.add("hidden");
  $("home").classList.remove("hidden");
  $("back").classList.add("hidden");
};

const val = id => Math.max(0, Number($(id).value) || 0);
const fmt = x => Number(x).toLocaleString("en-US", {
  maximumFractionDigits: 2
});

$("run").onclick = () => {
  const u = $("unit").value;
  const f = u === "ft" ? 0.3048 : 1;
  const count = Math.max(1, Math.floor(val("qty")));

  const l = val("L") * f;
  const w = val("W") * f;
  const h = val("H") * f;

  let wet = $("work").value === "plaster"
    ? l * h * count
    : l * w * h * count;

  const ratio = $("ratio").value.split(":").map(Number);
  const total = ratio.reduce((a, b) => a + b, 0);

  const dry = wet * 1.54 * (1 + val("waste") / 100);

  const cementM3 = dry * ratio[0] / total;
  const sandM3 = dry * ratio[1] / total;
  const stoneM3 = dry * ratio[2] / total;

  const bags = cementM3 / 0.0347;

  const toUnit = x => u === "ft"
    ? x / 0.028316846592
    : x;

  const unit = u === "ft" ? "ঘনফুট" : "ঘনমিটার";

  const dia = val("dia");
  const totalBarM = val("barL") * f * val("bars") * count;

  const steel = dia * dia / 162 * totalBarM *
    (1 + val("waste") / 100);

  $("result").innerHTML = `
    <b>${page} — আনুমানিক ফলাফল</b><br>
    মোট ভেজা পরিমাণ: <b>${fmt(toUnit(wet))} ${unit}</b><br>
    সিমেন্ট: ${fmt(bags)} ব্যাগ<br>
    বালু: ${fmt(toUnit(sandM3))} ${unit}<br>
    পাথর/খোয়া: ${fmt(toUnit(stoneM3))} ${unit}<br>
    রডের পিস: ${fmt(val("bars") * count)} টি<br>
    রডের আনুমানিক ওজন: ${fmt(steel)} কেজি<br>
    <span class="hint">
      রডের ওজন: ব্যাস² ÷ ১৬২ × মোট দৈর্ঘ্য (মিটার)।
      ক্লিয়ার কভার তথ্য নথিভুক্ত হচ্ছে, কিন্তু কাটিং লেন্থ
      থেকে এখনো বাদ দেওয়া হয় না।
    </span>
  `;

  $("result").classList.remove("hidden");
};

$("clear").onclick = () => {
  ["L", "W", "H", "barL", "note"].forEach(id => {
    $(id).value = "";
  });

  $("qty").value = 1;
  $("bars").value = 4;
  $("cover").value = 1;
  $("waste").value = 5;
  $("result").classList.add("hidden");
};

const ids = [
  "unit", "qty", "L", "W", "H", "work", "ratio",
  "waste", "dia", "bars", "barL", "cover",
  "coverUnit", "note"
];

const snapshot = () =>
  Object.fromEntries(ids.map(id => [id, $(id).value]));

$("save").onclick = () => {
  const name = $("note").value.trim() ||
    prompt("প্রজেক্টের নাম লিখুন");

  if (!name) return;

  const all = JSON.parse(
    localStorage.getItem("rajmistri_projects") || "[]"
  );

  all.push({
    name,
    page,
    data: snapshot(),
    savedAt: new Date().toLocaleString("bn-BD")
  });

  localStorage.setItem("rajmistri_projects", JSON.stringify(all));
  alert("এই ডিভাইসে প্রজেক্ট সংরক্ষিত হয়েছে।");
};

$("list").onclick = () => {
  const all = JSON.parse(
    localStorage.getItem("rajmistri_projects") || "[]"
  );

  $("saved").innerHTML = all.length
    ? all.map((p, i) =>
        `<p>${p.name} — ${p.savedAt}
        <button class="soft" data-i="${i}">লোড</button></p>`
      ).join("")
    : "কোনো প্রজেক্ট নেই";

  $("saved").querySelectorAll("button").forEach(b => {
    b.onclick = () => {
      const p = all[Number(b.dataset.i)];
      Object.entries(p.data).forEach(([k, v]) => {
        $(k).value = v;
      });
      openPage(p.page);
    };
  });
};

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(console.error);
  });
}

