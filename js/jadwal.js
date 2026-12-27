// js/jadwal.js
// Logika untuk Manajemen Jadwal Mengajar (Tambah, Edit, Hapus) & Tampilan Jadwal Hari Ini di Dasbor

const urutanHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// Mengisi pilihan dropdown Kelas dan Mapel pada form Jadwal
async function isiDropdownJadwal() {
    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();

    const selKelas = document.getElementById('jadwal-kelas');
    const selMapel = document.getElementById('jadwal-mapel');

    if (selKelas) {
        const nilaiLama = selKelas.value;
        selKelas.innerHTML = allKelas.length
            ? allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('')
            : `<option value="">-- Buat kelas dulu --</option>`;
        if (nilaiLama) selKelas.value = nilaiLama;
    }

    if (selMapel) {
        const nilaiLama = selMapel.value;
        selMapel.innerHTML = allMapel.length
            ? allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('')
            : `<option value="">-- Buat mapel dulu --</option>`;
        if (nilaiLama) selMapel.value = nilaiLama;
    }
}

// Tambah atau Simpan Perubahan (Edit) jadwal ke database lokal
async function simpanJadwal(event) {
    event.preventDefault();

    const editId = document.getElementById('jadwal-edit-id').value;
    const hari = document.getElementById('jadwal-hari').value;
    const jamKe = document.getElementById('jadwal-jam-ke').value.trim();
    const jamMulai = document.getElementById('jadwal-mulai').value;
    const jamSelesai = document.getElementById('jadwal-selesai').value;
    const idKelas = Number(document.getElementById('jadwal-kelas').value);
    const idMapel = Number(document.getElementById('jadwal-mapel').value);

    if (!idKelas || !idMapel) {
        alert('Pastikan Anda sudah menambahkan data Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    const dataJadwal = {
        hari: hari,
        jam_ke: jamKe,
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
        id_kelas: idKelas,
        id_mapel: idMapel
    };

    if (editId) {
        // Mode Edit: Perbarui data yang ada
        await db.jadwal.update(Number(editId), dataJadwal);
        batalEditJadwal();
    } else {
        // Mode Tambah Baru
        await db.jadwal.add(dataJadwal);
        document.getElementById('jadwal-jam-ke').value = '';
    }

    loadJadwal();
    loadDashboard();
}

// Memasukkan data jadwal ke form untuk diedit
async function editJadwal(id) {
    const j = await db.jadwal.get(id);
    if (!j) return;

    await isiDropdownJadwal();

    document.getElementById('jadwal-edit-id').value = j.id;
    document.getElementById('jadwal-hari').value = j.hari;
    document.getElementById('jadwal-jam-ke').value = j.jam_ke || '';
    document.getElementById('jadwal-mulai').value = j.jam_mulai;
    document.getElementById('jadwal-selesai').value = j.jam_selesai;
    document.getElementById('jadwal-kelas').value = j.id_kelas;
    document.getElementById('jadwal-mapel').value = j.id_mapel;

    // Ubah tampilan judul & tombol form menjadi mode Edit
    document.getElementById('form-jadwal-title').innerHTML = `<i class="bi bi-pencil-square text-warning me-1"></i> Edit Jadwal Mengajar`;
    document.getElementById('btn-simpan-jadwal').innerHTML = `<i class="bi bi-check-circle me-1"></i> Simpan Perubahan`;
    document.getElementById('btn-simpan-jadwal').classList.replace('btn-primary', 'btn-warning');
    document.getElementById('btn-batal-edit-jadwal').classList.remove('d-none');

    // Scroll halus ke atas agar form langsung terlihat di layar HP
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Membatalkan mode edit dan mengembalikan form ke kondisi awal
function batalEditJadwal() {
    document.getElementById('jadwal-edit-id').value = '';
    document.getElementById('jadwal-jam-ke').value = '';
    document.getElementById('jadwal-mulai').value = '07:30';
    document.getElementById('jadwal-selesai').value = '09:00';

    document.getElementById('form-jadwal-title').textContent = 'Tambah Jadwal Mengajar';
    document.getElementById('btn-simpan-jadwal').innerHTML = `<i class="bi bi-plus-circle me-1"></i> Simpan Jadwal`;
    document.getElementById('btn-simpan-jadwal').classList.replace('btn-warning', 'btn-primary');
    document.getElementById('btn-batal-edit-jadwal').classList.add('d-none');
}

// Menampilkan daftar jadwal di tab Jadwal
async function loadJadwal() {
    await isiDropdownJadwal();

    const filterHari = document.getElementById('filter-jadwal-hari')?.value || '';
    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();
    const kelasMap = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));
    const mapelMap = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));

    let list = filterHari
        ? await db.jadwal.where('hari').equals(filterHari).toArray()
        : await db.jadwal.toArray();

    // Urutkan berdasarkan urutan hari lalu jam mulai
    list.sort((a, b) => {
        const diffHari = urutanHari.indexOf(a.hari) - urutanHari.indexOf(b.hari);
        if (diffHari !== 0) return diffHari;
        return (a.jam_mulai || '').localeCompare(b.jam_mulai || '');
    });

    const container = document.getElementById('list-jadwal');
    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada jadwal mengajar.</div>`;
        return;
    }

    container.innerHTML = list.map(j => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                    <span class="badge bg-primary-subtle text-primary">${j.hari}</span>
                    <small class="fw-semibold text-dark">${j.jam_mulai} - ${j.jam_selesai}</small>
                    ${j.jam_ke ? `<small class="text-muted">(Jam ke-${j.jam_ke})</small>` : ''}
                </div>
                <div class="fw-semibold">${mapelMap[j.id_mapel] || 'Mapel dihapus'}</div>
                <small class="text-muted"><i class="bi bi-building me-1"></i>Kelas ${kelasMap[j.id_kelas] || 'Dihapus'}</small>
            </div>
            <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-primary" onclick="editJadwal(${j.id})" title="Edit">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="hapusJadwal(${j.id})" title="Hapus">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

async function hapusJadwal(id) {
    if (!confirm('Hapus jadwal ini?')) return;
    await db.jadwal.delete(id);
    if (Number(document.getElementById('jadwal-edit-id').value) === id) {
        batalEditJadwal();
    }
    loadJadwal();
    loadDashboard();
}

// Menampilkan Jadwal Mengajar Hari Ini di halaman Beranda / Dasbor
async function loadJadwalHariIni() {
    const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const hariIni = namaHari[new Date().getDay()];

    const labelHari = document.getElementById('dash-hari-ini');
    if (labelHari) labelHari.textContent = hariIni;

    const container = document.getElementById('dash-jadwal-hari-ini');
    if (!container) return;

    if (hariIni === 'Minggu') {
        container.innerHTML = `
            <div class="text-center py-3 text-muted small">
                <i class="bi bi-cup-hot fs-3 d-block mb-1 text-primary opacity-75"></i>
                Hari Minggu — Tidak ada jadwal mengajar.
            </div>`;
        return;
    }

    const list = await db.jadwal.where('hari').equals(hariIni).toArray();
    if (list.length === 0) {
        container.innerHTML = `
            <div class="text-center py-3 text-muted small">
                <i class="bi bi-calendar-check fs-3 d-block mb-1 opacity-50"></i>
                Tidak ada jadwal mengajar untuk hari <b>${hariIni}</b>.
            </div>`;
        return;
    }

    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();
    const kelasMap = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));
    const mapelMap = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));

    list.sort((a, b) => (a.jam_mulai || '').localeCompare(b.jam_mulai || ''));

    container.innerHTML = list.map(j => `
        <div class="d-flex justify-content-between align-items-center p-2 mb-2 rounded-3 border bg-light">
            <div>
                <div class="fw-bold text-dark">${mapelMap[j.id_mapel] || 'Mapel'}</div>
                <small class="text-muted">
                    <i class="bi bi-building me-1"></i>${kelasMap[j.id_kelas] || 'Kelas'}
                    ${j.jam_ke ? `• Jam ke-${j.jam_ke}` : ''}
                </small>
            </div>
            <div class="text-end">
                <span class="badge bg-primary rounded-pill">${j.jam_mulai} - ${j.jam_selesai}</span>
            </div>
        </div>
    `).join('');
}