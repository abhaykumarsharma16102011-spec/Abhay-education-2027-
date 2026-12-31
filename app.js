const subjects = {
  "10": [
    "Mathematics", "Science", "English", "Hindi",
    "Social Science", "Sanskrit", "Computer"
  ],
  "11": [
    "Mathematics", "Physics", "Chemistry", "Biology",
    "English", "Hindi", "Computer Science",
    "Accountancy", "Business Studies", "Economics",
    "History", "Geography", "Political Science", "Sociology"
  ],
  "12": [
    "Mathematics", "Physics", "Chemistry", "Biology",
    "English", "Hindi", "Computer Science",
    "Accountancy", "Business Studies", "Economics",
    "History", "Geography", "Political Science", "Sociology"
  ]
};

const icons = {
  "Mathematics": "📐",
  "Physics": "⚛️",
  "Chemistry": "🧪",
  "Biology": "🧬",
  "English": "📖",
  "Hindi": "📚",
  "Science": "🔬",
  "Social Science": "🌍",
  "Sanskrit": "🕉️",
  "Computer": "💻",
  "Computer Science": "💻",
  "Accountancy": "🧮",
  "Business Studies": "💼",
  "Economics": "📊",
  "History": "🏛️",
  "Geography": "🌎",
  "Political Science": "⚖️",
  "Sociology": "👥"
};

let currentClass = "";
let currentSubject = "";
let db;
let viewerURL = null;

const request = indexedDB.open("NotesLibraryDB", 1);

request.onupgradeneeded = function(event) {
  const database = event.target.result;

  if (!database.objectStoreNames.contains("notes")) {
    database.createObjectStore("notes", {
      keyPath: "id",
      autoIncrement: true
    });
  }
};

request.onsuccess = function(event) {
  db = event.target.result;
  console.log("Notes database ready");
};

request.onerror = function() {
  showToast("Database could not be opened!");
};

function openClass(classNumber) {
  currentClass = classNumber;

  document.getElementById("homeScreen").classList.add("hidden");
  document.getElementById("notesScreen").classList.add("hidden");
  document.getElementById("subjectScreen").classList.remove("hidden");

  document.getElementById("classTitle").textContent =
    "CLASS " + classNumber;

  const grid = document.getElementById("subjectGrid");
  grid.innerHTML = "";

  subjects[classNumber].forEach(subject => {
    const card = document.createElement("button");
    card.className = "subject-card";

    const icon = document.createElement("div");
    icon.className = "subject-icon";
    icon.textContent = icons[subject] || "📘";

    const info = document.createElement("div");

    const heading = document.createElement("h3");
    heading.textContent = subject;

    const description = document.createElement("p");
    description.textContent = "Open subject →";

    info.append(heading, description);
    card.append(icon, info);

    card.onclick = () => openSubject(subject);

    grid.appendChild(card);
  });
}

function openSubject(subject) {
  currentSubject = subject;

  document.getElementById("subjectScreen").classList.add("hidden");
  document.getElementById("notesScreen").classList.remove("hidden");

  document.getElementById("subjectTitle").textContent = subject;
  document.getElementById("notesSubtitle").textContent =
    "CLASS " + currentClass + " • " + subject;

  loadNotes();
}

function goHome() {
  document.getElementById("homeScreen").classList.remove("hidden");
  document.getElementById("subjectScreen").classList.add("hidden");
  document.getElementById("notesScreen").classList.add("hidden");
}

function goSubjects() {
  document.getElementById("homeScreen").classList.add("hidden");
  document.getElementById("subjectScreen").classList.remove("hidden");
  document.getElementById("notesScreen").classList.add("hidden");
}

function saveNote(file) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("notes", "readwrite");
    const store = transaction.objectStore("notes");

    store.add({
      className: currentClass,
      subjectName: currentSubject,
      file: file,
      fileName: file.name,
      createdAt: Date.now()
    });

    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function getAllNotes() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("notes", "readonly");
    const store = transaction.objectStore("notes");
    const getRequest = store.getAll();

    getRequest.onsuccess = () => resolve(getRequest.result);
    getRequest.onerror = () => reject(getRequest.error);
  });
}

async function loadNotes() {
  if (!db) return;

  const allNotes = await getAllNotes();

  const filtered = allNotes.filter(note =>
    note.className === currentClass &&
    note.subjectName === currentSubject
  );

  const grid = document.getElementById("notesGrid");
  const empty = document.getElementById("emptyState");

  grid.innerHTML = "";

  filtered.sort((a, b) => a.createdAt - b.createdAt);

  document.getElementById("noteCount").textContent = filtered.length;

  empty.classList.toggle("hidden", filtered.length > 0);

  filtered.forEach((note, index) => {
    const card = document.createElement("div");
    card.className = "note-card";

    const image = document.createElement("img");
    image.className = "note-image";
    image.alt = "Notes page " + (index + 1);

    const url = URL.createObjectURL(note.file);
    image.src = url;

    image.onclick = () => openViewer(url);

    const details = document.createElement("div");
    details.className = "note-details";

    const name = document.createElement("strong");
    name.textContent = "Page " + (index + 1);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "🗑 Delete";

    deleteButton.onclick = () => deleteNote(note.id);

    details.append(name, deleteButton);
    card.append(image, details);
    grid.appendChild(card);
  });
}

document.getElementById("fileInput").addEventListener(
  "change",
  async function(event) {

    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    if (!db) {
      showToast("Database is still loading. Try again.");
      event.target.value = "";
      return;
    }

    const images = files.filter(file =>
      file.type.startsWith("image/")
    );

    if (images.length !== files.length) {
      showToast("Only image files are supported.");
    }

    try {
      for (const file of images) {
        await saveNote(file);
      }

      await loadNotes();
      showToast(images.length + " notes uploaded successfully!");

    } catch (error) {
      console.error(error);
      showToast("Upload failed. Storage may be full.");
    }

    event.target.value = "";
  }
);

function deleteNote(id) {
  if (!confirm("Are you sure you want to delete this notes page?")) {
    return;
  }

  const transaction = db.transaction("notes", "readwrite");
  const store = transaction.objectStore("notes");

  store.delete(id);

  transaction.oncomplete = () => {
    loadNotes();
    showToast("Notes page deleted!");
  };
}

function openViewer(url) {
  if (viewerURL) {
    URL.revokeObjectURL(viewerURL);
  }

  viewerURL = url;

  document.getElementById("viewerImage").src = url;
  document.getElementById("viewer").classList.remove("hidden");
}

function closeViewer() {
  document.getElementById("viewer").classList.add("hidden");
  document.getElementById("viewerImage").src = "";

  if (viewerURL) {
    URL.revokeObjectURL(viewerURL);
    viewerURL = null;
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.style.display = "block";

  setTimeout(() => {
    toast.style.display = "none";
  }, 2500);
}
