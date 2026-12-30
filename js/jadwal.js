// js/jadwal.js
// Logika untuk Manajemen Jadwal Mengajar (Tambah, Edit, Hapus), Jadwal Hari Ini & Notifikasi Pengingat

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
        await db.jadwal.update(Number(editId), dataJadwal);
        batalEditJadwal();
    } else {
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

    document.getElementById('form-jadwal-title').innerHTML = `<i class="bi bi-pencil-square text-warning me-1"></i> Edit Jadwal Mengajar`;
    document.getElementById('btn-simpan-jadwal').innerHTML = `<i class="bi bi-check-circle me-1"></i> Simpan Perubahan`;
    document.getElementById('btn-simpan-jadwal').classList.replace('btn-primary', 'btn-warning');
    document.getElementById('btn-batal-edit-jadwal').classList.remove('d-none');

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

// ========================
// NOTIFIKASI PENGINGAT JADWAL (2 MENIT & 1 MENIT SEBELUM MULAI)
// ========================
function updateStatusTombolNotifikasi() {
    const label = document.getElementById('status-notif-jadwal');
    if (!label) return;
    if (!('Notification' in window)) {
        label.textContent = 'Browser ini tidak mendukung notifikasi sistem (banner dalam aplikasi tetap aktif).';
        return;
    }
    if (Notification.permission === 'granted') {
        label.innerHTML = '<span class="text-success fw-semibold"><i class="bi bi-check-circle me-1"></i>Notifikasi HP aktif</span> (pengingat 2 menit & 1 menit sebelum jadwal).';
    } else if (Notification.permission === 'denied') {
        label.innerHTML = '<span class="text-danger">Izin notifikasi diblokir di pengaturan browser HP.</span>';
    } else {
        label.textContent = 'Notifikasi HP belum diaktifkan. Tekan tombol di atas untuk mengaktifkan.';
    }
}

async function aktifkanNotifikasiJadwal() {
    if (!('Notification' in window)) {
        alert('Browser Anda tidak mendukung notifikasi sistem, namun peringatan banner dalam aplikasi tetap berjalan.');
        return;
    }
    const hasil = await Notification.requestPermission();
    updateStatusTombolNotifikasi();
    if (hasil === 'granted') {
        bunyikanPengingat();
        tampilkanNotifikasiSistem('SiAjar KM', 'Pengingat jadwal mengajar (2 menit & 1 menit sebelumnya) sudah aktif.');
    }
}

function bunyikanPengingat() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
    } catch (_) {}
}

function tampilkanNotifikasiSistem(judul, pesan) {
    if ('Notification' in window && Notification.permission === 'granted') {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(reg => {
                reg.showNotification(judul, { body: pesan, tag: judul + pesan });
            }).catch(() => {
                new Notification(judul, { body: pesan });
            });
        } else {
            new Notification(judul, { body: pesan });
        }
    }

    // Banner peringatan di dalam aplikasi
    let banner = document.getElementById('banner-notif-jadwal');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'banner-notif-jadwal';
        banner.className = 'alert alert-warning shadow position-fixed start-50 translate-middle-x m-0 px-3 py-2 small';
        banner.style.cssText = 'top: 68px; z-index: 2000; width: calc(100% - 24px); max-width: 680px;';
        document.body.appendChild(banner);
    }
    banner.innerHTML = `
        <div class="d-flex justify-content-between align-items-start gap-2">
            <div><i class="bi bi-bell-fill text-warning me-1"></i><strong>${judul}:</strong> ${pesan}</div>
            <button type="button" class="btn-close btn-sm" onclick="this.closest('#banner-notif-jadwal').remove()"></button>
        </div>
    `;
}

async function cekPengingatJadwal() {
    const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const now = new Date();
    const hariIni = namaHari[now.getDay()];
    if (hariIni === 'Minggu') return;

    const menitSekarang = now.getHours() * 60 + now.getMinutes();
    const tglKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const jadwalHariIni = await db.jadwal.where('hari').equals(hariIni).toArray();
    if (jadwalHariIni.length === 0) return;

    const [allKelas, allMapel] = await Promise.all([db.kelas.toArray(), db.mapel.toArray()]);
    const kelasMap = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));
    const mapelMap = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));

    for (const j of jadwalHariIni) {
        if (!j.jam_mulai || !j.jam_mulai.includes(':')) continue;
        const [h, m] = j.jam_mulai.split(':').map(Number);
        const selisihMenit = (h * 60 + m) - menitSekarang;

        if (selisihMenit === 2 || selisihMenit === 1) {
            const storageKey = `notif_jadwal_${tglKey}_${j.id}_m${selisihMenit}`;
            if (localStorage.getItem(storageKey)) continue;
            localStorage.setItem(storageKey, '1');

            const namaKelas = kelasMap[j.id_kelas] || 'Kelas';
            const namaMapel = mapelMap[j.id_mapel] || 'Mapel';
            const judul = `Jadwal Mengajar ${selisihMenit} Menit Lagi`;
            const pesan = `${namaMapel} di ${namaKelas} mulai pukul ${j.jam_mulai} WITA.`;

            bunyikanPengingat();
            tampilkanNotifikasiSistem(judul, pesan);
        }
    }
}

function mulaiPengingatJadwal() {
    cekPengingatJadwal();
    setInterval(cekPengingatJadwal, 15000);
}