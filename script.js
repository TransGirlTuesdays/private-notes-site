const SUPABASE_URL = "https://pkjcbjpndwymmspvbozy.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBramNianBuZHd5bW1zcHZib3p5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNjExMTksImV4cCI6MjA5NTczNzExOX0.C2k5tgnzo8lKmeyiQZ4CsR820PZARt-l-KRfERalH98";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");

const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

const categoriesContainer = document.getElementById("categories");
const categoryNameInput = document.getElementById("categoryName");
const addCategoryButton = document.getElementById("addCategoryButton");

let currentUser = null;

loginButton.addEventListener("click", login);
logoutButton.addEventListener("click", logout);
addCategoryButton.addEventListener("click", addCategory);

async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    showLogin();
    return;
  }

  if (data.session) {
    currentUser = data.session.user;
    showApp();
    await loadCategories();
  } else {
    showLogin();
  }
}

async function login() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    alert("Enter your email and password.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    alert("Login failed. Check the email and password.");
    console.error(error);
    return;
  }

  currentUser = data.user;
  showApp();
  await loadCategories();
}

async function logout() {
  await supabaseClient.auth.signOut();

  currentUser = null;
  categoriesContainer.innerHTML = "";
  showLogin();
}

function showLogin() {
  authSection.hidden = false;
  appSection.hidden = true;
}

function showApp() {
  authSection.hidden = true;
  appSection.hidden = false;
}

async function loadCategories() {
  const { data: categories, error } = await supabaseClient
  .from("categories")
  .select(`
  id,
  name,
  created_at,
  notes (
    id,
    content,
    created_at
  )
  `)
  .order("created_at", { ascending: true });

  if (error) {
    alert("Could not load categories.");
    console.error(error);
    return;
  }

  renderCategories(categories || []);
}

function renderCategories(categories) {
  categoriesContainer.innerHTML = "";

  if (!categories.length) {
    categoriesContainer.innerHTML = "<p>No categories yet. Add one above.</p>";
    return;
  }

  categories.forEach((category) => {
    const categoryElement = document.createElement("article");
    categoryElement.className = "category";

    categoryElement.innerHTML = `
    <div class="category-header">
    <h2>${escapeHtml(category.name)}</h2>
    <button class="delete" data-delete-category="${category.id}">
    Delete
    </button>
    </div>

    <div class="note-form">
    <textarea placeholder="Write a note..."></textarea>
    <button data-add-note="${category.id}">Add Note</button>
    </div>

    <div class="notes">
    ${
      category.notes && category.notes.length
      ? category.notes
      .map(
        (note) => `
        <div class="note">
        <p>${escapeHtml(note.content)}</p>
        <button class="delete" data-delete-note="${note.id}">
        Delete Note
        </button>
        </div>
        `
      )
      .join("")
      : "<p>No notes in this category yet.</p>"
    }
    </div>
    `;

    categoriesContainer.appendChild(categoryElement);
  });
}

async function addCategory() {
  const name = categoryNameInput.value.trim();

  if (!name || !currentUser) return;

  const { error } = await supabaseClient
  .from("categories")
  .insert({
    name,
    user_id: currentUser.id
  });

  if (error) {
    alert("Could not add category.");
    console.error(error);
    return;
  }

  categoryNameInput.value = "";
  await loadCategories();
}

async function addNote(categoryId, textarea) {
  const content = textarea.value.trim();

  if (!content || !currentUser) return;

  const { error } = await supabaseClient
  .from("notes")
  .insert({
    category_id: categoryId,
    content,
    user_id: currentUser.id
  });

  if (error) {
    alert("Could not add note.");
    console.error(error);
    return;
  }

  textarea.value = "";
  await loadCategories();
}

async function deleteCategory(categoryId) {
  const confirmed = confirm("Delete this category and all its notes?");

  if (!confirmed) return;

  const { error } = await supabaseClient
  .from("categories")
  .delete()
  .eq("id", categoryId);

  if (error) {
    alert("Could not delete category.");
    console.error(error);
    return;
  }

  await loadCategories();
}

async function deleteNote(noteId) {
  const confirmed = confirm("Delete this note?");

  if (!confirmed) return;

  const { error } = await supabaseClient
  .from("notes")
  .delete()
  .eq("id", noteId);

  if (error) {
    alert("Could not delete note.");
    console.error(error);
    return;
  }

  await loadCategories();
}

categoriesContainer.addEventListener("click", (event) => {
  const addNoteButton = event.target.closest("[data-add-note]");
  const deleteCategoryButton = event.target.closest("[data-delete-category]");
  const deleteNoteButton = event.target.closest("[data-delete-note]");

  if (addNoteButton) {
    const categoryId = addNoteButton.dataset.addNote;
    const textarea = addNoteButton
    .closest(".category")
    .querySelector("textarea");

    addNote(categoryId, textarea);
  }

  if (deleteCategoryButton) {
    const categoryId = deleteCategoryButton.dataset.deleteCategory;
    deleteCategory(categoryId);
  }

  if (deleteNoteButton) {
    const noteId = deleteNoteButton.dataset.deleteNote;
    deleteNote(noteId);
  }
});

function escapeHtml(value) {
  return String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");
}

checkSession();
