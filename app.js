import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js";

// Zamijeni ove vrijednosti podacima iz svog Firebase projekta
const firebaseConfig = {
  apiKey: "TVOJ_API_KEY",
  authDomain: "TVOJ_PROJEKAT.firebaseapp.com",
  projectId: "TVOJ_PROJEKAT",
  storageBucket: "TVOJ_PROJEKAT.appspot.com",
  messagingSenderId: "TVOJ_SENDER_ID",
  appId: "TVOJ_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

// DOM elementi
const googleBtn = document.getElementById("google-btn");
const facebookBtn = document.getElementById("facebook-btn");
const logoutBtn = document.getElementById("logout-btn");
const userInfo = document.getElementById("user-info");
const userInfoAuth = document.getElementById("user-info-auth");
const userAvatar = document.getElementById("user-avatar");
const guestSection = document.getElementById("guest-section");
const protectedSection = document.getElementById("protected-section");

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskSubjectInput = document.getElementById("task-subject");
const taskDueInput = document.getElementById("task-due");
const taskListEl = document.getElementById("task-list");
const totalCountEl = document.getElementById("total-count");
const doneCountEl = document.getElementById("done-count");
const filterButtons = document.querySelectorAll(".chip");
const toastEl = document.getElementById("toast");

const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="32" fill="#dbeafe"/>
      <circle cx="32" cy="24" r="11" fill="#2563eb"/>
      <path d="M12 54c2-11 11-17 20-17s18 6 20 17" fill="#2563eb"/>
    </svg>`
  );

let currentUser = null;
let unsubscribeTasks = null;
let allTasks = [];
let currentFilter = "all";

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 3000);
}

function escapeHtml(str = "") {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Prijava putem Googlea
googleBtn.addEventListener("click", async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    showToast(`Prijavljeni ste kao ${result.user.displayName || result.user.email}`);
  } catch (err) {
    console.error("Google login greška:", err);
    showToast(`Greška pri Google prijavi: ${err.code || err.message}`);
  }
});

// Opcionalna prijava putem Facebooka
facebookBtn.addEventListener("click", async () => {
  try {
    const result = await signInWithPopup(auth, facebookProvider);
    showToast(`Prijavljeni ste putem Facebooka (${result.user.displayName || result.user.email})`);
  } catch (err) {
    console.error("Facebook login greška:", err);
    showToast(`Facebook prijava nije uspjela: ${err.code || err.message}`);
  }
});

// Odjava
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showToast("Odjavljeni ste.");
  } catch (err) {
    console.error("Logout greška:", err);
    showToast("Greška pri odjavi.");
  }
});

// Praćenje stanja autentifikacije
onAuthStateChanged(auth, (user) => {
  currentUser = user;

  if (unsubscribeTasks) {
    unsubscribeTasks();
    unsubscribeTasks = null;
  }

  if (user) {
    const displayName = escapeHtml(user.displayName || "Korisnik");
    const email = escapeHtml(user.email || "bez emaila");

    googleBtn.style.display = "none";
    facebookBtn.style.display = "none";
    logoutBtn.style.display = "inline-block";

    guestSection.style.display = "none";
    protectedSection.style.display = "grid";

    userInfoAuth.innerHTML = `Dobrodošao/la, <b>${displayName}</b> (${email})`;
    userAvatar.src = user.photoURL || FALLBACK_AVATAR;
    userAvatar.onerror = () => {
      userAvatar.src = FALLBACK_AVATAR;
    };

    subscribeToUserTasks(user.uid);
  } else {
    googleBtn.style.display = "inline-block";
    facebookBtn.style.display = "inline-block";
    logoutBtn.style.display = "none";

    guestSection.style.display = "block";
    protectedSection.style.display = "none";

    userInfo.textContent = "Niste prijavljeni.";
    allTasks = [];
    renderTasks();
  }
});

// Pretplata na zadatke prijavljenog korisnika u Firestoreu
function subscribeToUserTasks(uid) {
  const q = query(
    collection(db, "tasks"),
    where("uid", "==", uid),
    orderBy("createdAt", "desc")
  );

  unsubscribeTasks = onSnapshot(
    q,
    (snapshot) => {
      allTasks = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      updateStats();
      renderTasks();
    },
    (err) => {
      console.error("Greška pri čitanju zadataka:", err);
      showToast("Nije moguće učitati zadatke iz baze.");
    }
  );
}

function updateStats() {
  const total = allTasks.length;
  const done = allTasks.filter((t) => t.completed).length;
  totalCountEl.textContent = String(total);
  doneCountEl.textContent = String(done);
}

function renderTasks() {
  const filtered = allTasks.filter((task) => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  if (filtered.length === 0) {
    taskListEl.innerHTML = `<li class="empty-state">Nema zadataka za prikaz u ovom filteru.</li>`;
    return;
  }

  taskListEl.innerHTML = filtered
    .map((task) => {
      const checkedAttr = task.completed ? "checked" : "";
      const completedClass = task.completed ? "completed" : "";
      const dueText = task.dueDate ? ` · Rok: ${escapeHtml(task.dueDate)}` : "";

      return `
        <li class="task-item ${completedClass}" data-id="${escapeHtml(task.id)}">
          <div class="task-left">
            <input
              type="checkbox"
              class="task-checkbox"
              ${checkedAttr}
              aria-label="Označi zadatak kao završen"
            />
            <div>
              <div class="task-title">${escapeHtml(task.title)}</div>
              <div class="task-meta">${escapeHtml(task.subject || "Općenito")}${dueText}</div>
            </div>
          </div>
          <button type="button" class="btn-delete">Obriši</button>
        </li>
      `;
    })
    .join("");
}

// Dodavanje novog zadatka
taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const title = taskTitleInput.value.trim();
  const subject = taskSubjectInput.value;
  const dueDate = taskDueInput.value;

  if (!title) return;

  try {
    await addDoc(collection(db, "tasks"), {
      uid: currentUser.uid,
      title,
      subject,
      dueDate,
      completed: false,
      createdAt: serverTimestamp()
    });

    taskForm.reset();
    showToast("Zadatak je dodan.");
  } catch (err) {
    console.error("Greška pri dodavanju:", err);
    showToast("Greška pri čuvanju zadatka.");
  }
});

// Označavanje završenog / brisanje zadatka (event delegation)
taskListEl.addEventListener("click", async (e) => {
  const itemEl = e.target.closest(".task-item");
  if (!itemEl || !currentUser) return;

  const taskId = itemEl.dataset.id;

  if (e.target.classList.contains("task-checkbox")) {
    const completed = e.target.checked;
    try {
      await updateDoc(doc(db, "tasks", taskId), { completed });
    } catch (err) {
      console.error("Greška pri ažuriranju:", err);
      showToast("Greška pri promjeni statusa.");
    }
  }

  if (e.target.classList.contains("btn-delete")) {
    try {
      await deleteDoc(doc(db, "tasks", taskId));
      showToast("Zadatak je obrisan.");
    } catch (err) {
      console.error("Greška pri brisanju:", err);
      showToast("Greška pri brisanju zadatka.");
    }
  }
});

// Filtriranje zadataka
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});
