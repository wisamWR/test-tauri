import type { Mahasiswa } from "./models/Mahasiswa";
import type { Dosen } from "./models/Dosen";
import { DatabaseConnection } from "./db/Database";
import { MahasiswaRepository } from "./db/MahasiswaRepository";
import { DosenRepository } from "./db/DosenRepository";

// Helper function to safely fetch HTMLElement from DOM
function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new (): T },
): T {
  const element = document.getElementById(id);

  if (!(element instanceof elementType)) {
    throw new Error(`Elemen #${id} tidak ditemukan di index.html`);
  }

  return element;
}

// ----------------------------------------------------
// SELECT HTML ELEMENTS
// ----------------------------------------------------

// Tab Elements
const tabMahasiswaBtn = requireElement("tab-mahasiswa-btn", HTMLButtonElement);
const tabDosenBtn = requireElement("tab-dosen-btn", HTMLButtonElement);
const panelMahasiswa = requireElement("panel-mahasiswa", HTMLDivElement);
const panelDosen = requireElement("panel-dosen", HTMLDivElement);

// Search Elements
const searchMahasiswa = requireElement("search-mahasiswa", HTMLInputElement);
const searchDosen = requireElement("search-dosen", HTMLInputElement);

// Mahasiswa Elements
const formMahasiswa = requireElement("form-mahasiswa", HTMLFormElement);
const tbodyMahasiswa = requireElement("table-body", HTMLTableSectionElement);
const editIdMahasiswa = requireElement("edit-id", HTMLInputElement);
const inputNim = requireElement("nim", HTMLInputElement);
const inputNama = requireElement("nama", HTMLInputElement);
const inputJurusan = requireElement("jurusan", HTMLInputElement);
const inputAngkatan = requireElement("angkatan", HTMLInputElement);
const inputIpk = requireElement("ipk", HTMLInputElement);
const btnClearMahasiswa = requireElement("btn-clear", HTMLButtonElement);

// Dosen Elements
const formDosen = requireElement("form-dosen", HTMLFormElement);
const tbodyDosen = requireElement("table-body-dosen", HTMLTableSectionElement);
const editIdDosen = requireElement("edit-id-dosen", HTMLInputElement);
const inputNidn = requireElement("nidn", HTMLInputElement);
const inputNamaDosen = requireElement("nama-dosen", HTMLInputElement);
const inputMatakuliah = requireElement("matakuliah", HTMLInputElement);
const inputEmail = requireElement("email", HTMLInputElement);
const btnClearDosen = requireElement("btn-clear-dosen", HTMLButtonElement);

// ----------------------------------------------------
// APPLICATION REPOSITORIES & STATE
// ----------------------------------------------------
let repoMahasiswa: MahasiswaRepository;
let repoDosen: DosenRepository;

let currentQueryMahasiswa = "";
let currentQueryDosen = "";

// ----------------------------------------------------
// INITIALIZATION
// ----------------------------------------------------
async function initApp(): Promise<void> {
  try {
    const db = await DatabaseConnection.getInstance();

    repoMahasiswa = new MahasiswaRepository(db);
    repoDosen = new DosenRepository(db);

    // Initial table loading
    await Promise.all([
      loadTableMahasiswa(),
      loadTableDosen()
    ]);

    setupEventListeners();
  } catch (error) {
    console.error("Gagal menginisialisasi database:", error);
    alert("Gagal memuat database sqlite. Cek console log.");
  }
}

// ----------------------------------------------------
// LOAD TABLES (MAHASISWA & DOSEN)
// ----------------------------------------------------

async function loadTableMahasiswa(): Promise<void> {
  let list: Mahasiswa[] = [];

  try {
    if (currentQueryMahasiswa.trim()) {
      list = await repoMahasiswa.searchByNim(currentQueryMahasiswa.trim());
    } else {
      list = await repoMahasiswa.findAll();
    }
  } catch (error) {
    console.error("Gagal mengambil data mahasiswa:", error);
  }

  if (list.length === 0) {
    tbodyMahasiswa.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          Tidak ada data mahasiswa ditemukan.
        </td>
      </tr>
    `;
    return;
  }

  tbodyMahasiswa.innerHTML = list
    .map((m: Mahasiswa) => {
      // Elegant badge depending on IPK range
      let badgeClass = "badge-ipk-low";
      const ipkVal = m.ipk ?? 0.0;
      if (ipkVal >= 3.5) {
        badgeClass = "badge-ipk-high";
      } else if (ipkVal >= 2.5) {
        badgeClass = "badge-ipk-mid";
      }

      return `
        <tr>
          <td>${m.nim}</td>
          <td><strong>${m.nama}</strong></td>
          <td>${m.jurusan}</td>
          <td>${m.angkatan}</td>
          <td>
            <span class="badge ${badgeClass}">${ipkVal.toFixed(2)}</span>
          </td>
          <td>
            <div class="action-buttons">
              <button
                type="button"
                class="btn-table btn-table-edit"
                data-id="${m.id}"
                data-nim="${m.nim}"
                data-nama="${m.nama}"
                data-jurusan="${m.jurusan}"
                data-angkatan="${m.angkatan}"
                data-ipk="${ipkVal}"
              >
                ✏️ Edit
              </button>
              <button
                type="button"
                class="btn-table btn-table-delete"
                data-id="${m.id}"
                data-nama="${m.nama}"
              >
                🗑️ Hapus
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function loadTableDosen(): Promise<void> {
  let list: Dosen[] = [];

  try {
    if (currentQueryDosen.trim()) {
      list = await repoDosen.searchByNidn(currentQueryDosen.trim());
    } else {
      list = await repoDosen.findAll();
    }
  } catch (error) {
    console.error("Gagal mengambil data dosen:", error);
  }

  if (list.length === 0) {
    tbodyDosen.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state">
          Tidak ada data dosen ditemukan.
        </td>
      </tr>
    `;
    return;
  }

  tbodyDosen.innerHTML = list
    .map((d: Dosen) => `
      <tr>
        <td>${d.nidn}</td>
        <td><strong>${d.nama}</strong></td>
        <td>${d.matakuliah}</td>
        <td><code>${d.email}</code></td>
        <td>
          <div class="action-buttons">
            <button
              type="button"
              class="btn-table btn-table-edit"
              data-id="${d.id}"
              data-nidn="${d.nidn}"
              data-nama="${d.nama}"
              data-matakuliah="${d.matakuliah}"
              data-email="${d.email}"
            >
              ✏️ Edit
            </button>
            <button
              type="button"
              class="btn-table btn-table-delete"
              data-id="${d.id}"
              data-nama="${d.nama}"
            >
              🗑️ Hapus
            </button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

// ----------------------------------------------------
// EVENT LISTENERS & DELEGATION
// ----------------------------------------------------
function setupEventListeners(): void {
  // --- TABS HANDLERS ---
  tabMahasiswaBtn.addEventListener("click", () => {
    tabMahasiswaBtn.classList.add("active");
    tabDosenBtn.classList.remove("active");
    panelMahasiswa.classList.add("active");
    panelDosen.classList.remove("active");
  });

  tabDosenBtn.addEventListener("click", () => {
    tabDosenBtn.classList.add("active");
    tabMahasiswaBtn.classList.remove("active");
    panelDosen.classList.add("active");
    panelMahasiswa.classList.remove("active");
  });

  // --- REAL-TIME SEARCH HANDLERS ---
  searchMahasiswa.addEventListener("input", async () => {
    currentQueryMahasiswa = searchMahasiswa.value;
    await loadTableMahasiswa();
  });

  searchDosen.addEventListener("input", async () => {
    currentQueryDosen = searchDosen.value;
    await loadTableDosen();
  });

  // --- MAHASISWA CRUD SUBMIT ---
  formMahasiswa.addEventListener("submit", async (e: SubmitEvent): Promise<void> => {
    e.preventDefault();

    const nimVal = inputNim.value.trim();
    const namaVal = inputNama.value.trim();
    const jurusanVal = inputJurusan.value.trim();
    const angkatanStr = inputAngkatan.value.trim();
    const ipkStr = inputIpk.value.trim();

    // 1. Validasi Angkatan
    if (!angkatanStr) {
      alert("Validasi Gagal: Angkatan tidak boleh kosong!");
      inputAngkatan.focus();
      return;
    }

    const angkatanVal = Number(angkatanStr);
    if (Number.isNaN(angkatanVal) || !Number.isInteger(angkatanVal) || angkatanVal <= 0) {
      alert("Validasi Gagal: Angkatan harus berupa angka tahun bulat yang valid!");
      inputAngkatan.focus();
      return;
    }

    // 2. Validasi IPK
    if (!ipkStr) {
      alert("Validasi Gagal: IPK tidak boleh kosong!");
      inputIpk.focus();
      return;
    }

    const ipkVal = Number(ipkStr);
    if (Number.isNaN(ipkVal) || ipkVal < 0 || ipkVal > 4.0) {
      alert("Validasi Gagal: IPK harus berupa angka desimal valid antara 0.00 hingga 4.00!");
      inputIpk.focus();
      return;
    }

    const payload: Omit<Mahasiswa, "id"> = {
      nim: nimVal,
      nama: namaVal,
      jurusan: jurusanVal,
      angkatan: angkatanVal,
      ipk: ipkVal,
    };

    try {
      if (editIdMahasiswa.value) {
        const id = Number(editIdMahasiswa.value);
        await repoMahasiswa.update(id, payload);
        alert(`Berhasil memperbarui data mahasiswa: ${namaVal}`);
      } else {
        // Cek duplikasi NIM sebelum insert
        const existing = await repoMahasiswa.findByNim(nimVal);
        if (existing) {
          alert(`Gagal: Mahasiswa dengan NIM ${nimVal} sudah terdaftar!`);
          inputNim.focus();
          return;
        }

        await repoMahasiswa.insert(payload);
        alert(`Berhasil menambahkan mahasiswa baru: ${namaVal}`);
      }

      resetFormMahasiswa();
      await loadTableMahasiswa();
    } catch (err) {
      console.error("Gagal menyimpan mahasiswa:", err);
      alert("Terjadi kesalahan saat menyimpan data mahasiswa. Cek console log.");
    }
  });

  // --- DOSEN CRUD SUBMIT ---
  formDosen.addEventListener("submit", async (e: SubmitEvent): Promise<void> => {
    e.preventDefault();

    const nidnVal = inputNidn.value.trim();
    const namaVal = inputNamaDosen.value.trim();
    const matakuliahVal = inputMatakuliah.value.trim();
    const emailVal = inputEmail.value.trim();

    // Validasi NIDN
    if (!nidnVal) {
      alert("Validasi Gagal: NIDN tidak boleh kosong!");
      inputNidn.focus();
      return;
    }

    // Validasi Email
    if (!emailVal || !emailVal.includes("@")) {
      alert("Validasi Gagal: Masukkan alamat email yang valid!");
      inputEmail.focus();
      return;
    }

    const payload: Omit<Dosen, "id"> = {
      nidn: nidnVal,
      nama: namaVal,
      matakuliah: matakuliahVal,
      email: emailVal,
    };

    try {
      if (editIdDosen.value) {
        const id = Number(editIdDosen.value);
        await repoDosen.update(id, payload);
        alert(`Berhasil memperbarui data dosen: ${namaVal}`);
      } else {
        // Cek duplikasi NIDN sebelum insert
        const existing = await repoDosen.findByNidn(nidnVal);
        if (existing) {
          alert(`Gagal: Dosen dengan NIDN ${nidnVal} sudah terdaftar!`);
          inputNidn.focus();
          return;
        }

        await repoDosen.insert(payload);
        alert(`Berhasil menambahkan dosen baru: ${namaVal}`);
      }

      resetFormDosen();
      await loadTableDosen();
    } catch (err) {
      console.error("Gagal menyimpan dosen:", err);
      alert("Terjadi kesalahan saat menyimpan data dosen. Cek console log.");
    }
  });

  // --- BUTTON RESET / CLEAR HANDLERS ---
  btnClearMahasiswa.addEventListener("click", resetFormMahasiswa);
  btnClearDosen.addEventListener("click", resetFormDosen);

  // ----------------------------------------------------
  // EVENT DELEGATION
  // ----------------------------------------------------

  // 1. Event Delegation untuk Table Mahasiswa
  tbodyMahasiswa.addEventListener("click", async (e: Event) => {
    const target = e.target as HTMLElement;

    // Tombol Edit
    const editBtn = target.closest(".btn-table-edit") as HTMLButtonElement | null;
    if (editBtn) {
      editIdMahasiswa.value = editBtn.dataset.id ?? "";
      inputNim.value = editBtn.dataset.nim ?? "";
      inputNama.value = editBtn.dataset.nama ?? "";
      inputJurusan.value = editBtn.dataset.jurusan ?? "";
      inputAngkatan.value = editBtn.dataset.angkatan ?? "";
      inputIpk.value = editBtn.dataset.ipk ?? "";
      
      // Scroll form ke tampilan teratas
      formMahasiswa.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Tombol Hapus
    const deleteBtn = target.closest(".btn-table-delete") as HTMLButtonElement | null;
    if (deleteBtn) {
      const id = Number(deleteBtn.dataset.id);
      const nama = deleteBtn.dataset.nama ?? "";

      if (Number.isNaN(id)) {
        alert("ID tidak valid!");
        return;
      }

      const confirmDelete = confirm(`Apakah Anda yakin ingin menghapus data mahasiswa bernama "${nama}"?`);
      if (!confirmDelete) return;

      try {
        const success = await repoMahasiswa.delete(id);
        if (success) {
          alert(`Data mahasiswa "${nama}" berhasil dihapus.`);
          await loadTableMahasiswa();
          
          // Reset form jika mahasiswa yang dihapus sedang diedit
          if (editIdMahasiswa.value === String(id)) {
            resetFormMahasiswa();
          }
        } else {
          alert("Gagal menghapus data: Data sudah tidak ada.");
        }
      } catch (err) {
        console.error("Gagal menghapus mahasiswa:", err);
        alert("Terjadi kesalahan saat menghapus mahasiswa.");
      }
    }
  });

  // 2. Event Delegation untuk Table Dosen
  tbodyDosen.addEventListener("click", async (e: Event) => {
    const target = e.target as HTMLElement;

    // Tombol Edit Dosen
    const editBtn = target.closest(".btn-table-edit") as HTMLButtonElement | null;
    if (editBtn) {
      editIdDosen.value = editBtn.dataset.id ?? "";
      inputNidn.value = editBtn.dataset.nidn ?? "";
      inputNamaDosen.value = editBtn.dataset.nama ?? "";
      inputMatakuliah.value = editBtn.dataset.matakuliah ?? "";
      inputEmail.value = editBtn.dataset.email ?? "";

      formDosen.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Tombol Hapus Dosen
    const deleteBtn = target.closest(".btn-table-delete") as HTMLButtonElement | null;
    if (deleteBtn) {
      const id = Number(deleteBtn.dataset.id);
      const nama = deleteBtn.dataset.nama ?? "";

      if (Number.isNaN(id)) {
        alert("ID tidak valid!");
        return;
      }

      const confirmDelete = confirm(`Apakah Anda yakin ingin menghapus data dosen bernama "${nama}"?`);
      if (!confirmDelete) return;

      try {
        const success = await repoDosen.delete(id);
        if (success) {
          alert(`Data dosen "${nama}" berhasil dihapus.`);
          await loadTableDosen();

          if (editIdDosen.value === String(id)) {
            resetFormDosen();
          }
        } else {
          alert("Gagal menghapus data: Data sudah tidak ada.");
        }
      } catch (err) {
        console.error("Gagal menghapus dosen:", err);
        alert("Terjadi kesalahan saat menghapus dosen.");
      }
    }
  });
}

// ----------------------------------------------------
// RESET FORMS
// ----------------------------------------------------
function resetFormMahasiswa(): void {
  formMahasiswa.reset();
  editIdMahasiswa.value = "";
}

function resetFormDosen(): void {
  formDosen.reset();
  editIdDosen.value = "";
}

// Start application
initApp();
