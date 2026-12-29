// js/nilai.js
// Logika untuk Penilaian Siswa (Formatif, Sumatif, SAS) & Administrasi Pembelajaran (Dokumen)

// ========================
// 1. INISIALISASI HALAMAN PENILAIAN
// ========================
async function initHalamanNilai() {
    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();

    const optKelas = allKelas.length
        ? allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('')
        : `<option value="">-- Buat kelas dulu --</option>`;

    const optMapel = allMapel.length
        ? allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('')
        : `<option value="">-- Buat mapel dulu --</option>`;

    const setSelect = (id, html) => {
        const el = document.getElementById(id);
        if (!el) return;
        const val = el.value;
        el.innerHTML = html;
        if (val && html.includes(`value="${val}"`)) el.value = val;
    };

    setSelect('nilai-kelas', optKelas);
    setSelect('nilai-mapel', optMapel);
    setSelect('rekap-kelas', optKelas);
    setSelect('rekap-mapel', optMapel);

    const tgl = document.getElementById('komponen-tanggal');
    if (tgl && !tgl.value) tgl.value = new Date().toISOString().split('T')[0];

    await loadKomponenNilai();
    await loadRekapNilai();
}

// ========================
// 2. KOMPONEN NILAI (Formatif, Sumatif, SAS)
// ========================
async function tambahKomponenNilai(event) {
    event.preventDefault();
    const idKelas = Number(document.getElementById('nilai-kelas').value);
    const idMapel = Number(document.getElementById('nilai-mapel').value);
    const kategori = document.getElementById('komponen-kategori').value;
    const judul = document.getElementById('komponen-judul').value.trim();
    const bobot = Number(document.getElementById('komponen-bobot').value) || 1;
    const tanggal = document.getElementById('komponen-tanggal').value;

    if (!idKelas || !idMapel) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    await db.komponen_nilai.add({
        id_kelas: idKelas,
        id_mapel: idMapel,
        kategori: kategori,
        judul: judul,
        bobot: bobot,
        tanggal: tanggal
    });

    document.getElementById('komponen-judul').value = '';
    await loadKomponenNilai();
}

async function loadKomponenNilai() {
    const idKelas = Number(document.getElementById('nilai-kelas')?.value || 0);
    const idMapel = Number(document.getElementById('nilai-mapel')?.value || 0);
    const container = document.getElementById('list-komponen-nilai');
    const panelInput = document.getElementById('panel-input-skor');
    if (!container) return;

    if (panelInput) panelInput.classList.add('d-none');

    if (!idKelas || !idMapel) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Pilih kelas dan mapel terlebih dahulu.</div>`;
        return;
    }

    const list = (await db.komponen_nilai
        .where('id_kelas').equals(idKelas)
        .toArray())
        .filter(k => k.id_mapel === idMapel);

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada komponen penilaian untuk kelas & mapel ini.</div>`;
        return;
    }

    const badgeColor = {
        Formatif: 'bg-info-subtle text-info',
        Sumatif: 'bg-warning-subtle text-warning',
        SAS: 'bg-danger-subtle text-danger'
    };

    container.innerHTML = list.map(k => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div>
                <div class="mb-1">
                    <span class="badge ${badgeColor[k.kategori] || 'bg-secondary-subtle text-secondary'} me-1">${k.kategori}</span>
                    <small class="text-muted">${k.tanggal || ''}</small>
                </div>
                <div class="fw-semibold small">${k.judul}</div>
            </div>
            <div class="d-flex gap-1">
                <button type="button" class="btn btn-sm btn-primary py-1 px-2" onclick="bukaInputSkor(${k.id})">
                    <i class="bi bi-pencil-square me-1"></i>Nilai
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger py-1 px-2" onclick="hapusKomponenNilai(${k.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

async function hapusKomponenNilai(idKomponen) {
    if (!confirm('Hapus komponen penilaian ini beserta seluruh nilai siswa di dalamnya?')) return;
    await db.nilai.where('id_komponen').equals(idKomponen).delete();
    await db.komponen_nilai.delete(idKomponen);
    await loadKomponenNilai();
    await loadRekapNilai();
}

// ========================
// 3. INPUT SKOR SISWA
// ========================
async function bukaInputSkor(idKomponen) {
    const komponen = await db.komponen_nilai.get(idKomponen);
    if (!komponen) return;

    document.getElementById('input-skor-komponen-id').value = komponen.id;
    document.getElementById('input-skor-judul').textContent = `${komponen.kategori}: ${komponen.judul}`;

    let siswaList = await db.siswa.where('id_kelas').equals(komponen.id_kelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    const nilaiTersimpan = await db.nilai.where('id_komponen').equals(komponen.id).toArray();
    const nilaiMap = Object.fromEntries(nilaiTersimpan.map(n => [n.id_siswa, n.skor]));

    const container = document.getElementById('list-input-skor-siswa');
    if (siswaList.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada siswa di kelas ini.</div>`;
    } else {
        container.innerHTML = siswaList.map((s, idx) => `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2">
                <div class="pe-2">
                    <div class="fw-semibold small">${idx + 1}. ${s.nama_siswa}</div>
                    <small class="text-muted">${s.jenis_kelamin}${s.nis ? ' • ' + s.nis : ''}</small>
                </div>
                <input type="number" min="0" max="100" step="0.1"
                    class="form-control form-control-sm text-center input-skor-item"
                    style="width: 78px;"
                    data-siswa-id="${s.id}"
                    value="${nilaiMap[s.id] !== undefined ? nilaiMap[s.id] : ''}"
                    placeholder="0-100">
            </div>
        `).join('');
    }

    const panel = document.getElementById('panel-input-skor');
    panel.classList.remove('d-none');
    panel.scrollIntoView({ behavior: 'smooth' });
}

async function simpanSemuaSkor(event) {
    event.preventDefault();
    const idKomponen = Number(document.getElementById('input-skor-komponen-id').value);
    if (!idKomponen) return;

    const komponen = await db.komponen_nilai.get(idKomponen);
    if (!komponen) return;

    // Hapus nilai lama untuk komponen ini lalu simpan nilai terbaru
    await db.nilai.where('id_komponen').equals(idKomponen).delete();

    const inputs = document.querySelectorAll('.input-skor-item');
    const dataBaru = [];
    inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val !== '') {
            dataBaru.push({
                id_komponen: idKomponen,
                id_siswa: Number(inp.getAttribute('data-siswa-id')),
                id_kelas: komponen.id_kelas,
                id_mapel: komponen.id_mapel,
                skor: Number(val)
            });
        }
    });

    if (dataBaru.length > 0) {
        await db.nilai.bulkAdd(dataBaru);
    }

    alert(`${dataBaru.length} nilai siswa berhasil disimpan!`);
    await loadRekapNilai();
}

// ========================
// 4. REKAP NILAI OTOMATIS
// ========================
async function loadRekapNilai() {
    const idKelas = Number(document.getElementById('rekap-kelas')?.value || 0);
    const idMapel = Number(document.getElementById('rekap-mapel')?.value || 0);
    const container = document.getElementById('tabel-rekap-nilai');
    if (!container) return;

    if (!idKelas || !idMapel) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Pilih kelas dan mapel untuk melihat rekap.</div>`;
        return;
    }

    let siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    if (siswaList.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada siswa di kelas ini.</div>`;
        return;
    }

    const komponenList = (await db.komponen_nilai
        .where('id_kelas').equals(idKelas)
        .toArray())
        .filter(k => k.id_mapel === idMapel);

    if (komponenList.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada data penilaian.</div>`;
        return;
    }

    const allNilai = await db.nilai.toArray();
    const nilaiByKomp = {};
    allNilai.forEach(n => {
        if (!nilaiByKomp[n.id_komponen]) nilaiByKomp[n.id_komponen] = {};
        nilaiByKomp[n.id_komponen][n.id_siswa] = n.skor;
    });

    const rata = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    const rows = siswaList.map((s, idx) => {
        const fArr = [], sArr = [], sasArr = [];
        komponenList.forEach(k => {
            const skor = nilaiByKomp[k.id]?.[s.id];
            if (skor !== undefined) {
                if (k.kategori === 'Formatif') fArr.push(skor);
                else if (k.kategori === 'Sumatif') sArr.push(skor);
                else if (k.kategori === 'SAS') sasArr.push(skor);
            }
        });

        const rF = rata(fArr);
        const rS = rata(sArr);
        const rSAS = rata(sasArr);

        const komponenAkhir = [rF, rS, rSAS].filter(v => v !== null);
        const nilaiAkhir = komponenAkhir.length ? (komponenAkhir.reduce((a, b) => a + b, 0) / komponenAkhir.length) : null;

        return `
            <tr>
                <td class="small">${idx + 1}</td>
                <td class="small fw-semibold">${s.nama_siswa}</td>
                <td class="small text-center">${rF !== null ? rF.toFixed(1) : '-'}</td>
                <td class="small text-center">${rS !== null ? rS.toFixed(1) : '-'}</td>
                <td class="small text-center">${rSAS !== null ? rSAS.toFixed(1) : '-'}</td>
                <td class="small text-center fw-bold text-primary">${nilaiAkhir !== null ? nilaiAkhir.toFixed(1) : '-'}</td>
            </tr>
        `;
    }).join('');

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-sm table-bordered table-hover mb-0 align-middle">
                <thead class="table-light">
                    <tr>
                        <th>No</th>
                        <th>Nama Siswa</th>
                        <th class="text-center">F</th>
                        <th class="text-center">S</th>
                        <th class="text-center">SAS</th>
                        <th class="text-center">Akhir</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
        <small class="text-muted d-block mt-2" style="font-size:0.72rem;">Keterangan: <b>F</b> = Rata-rata Formatif, <b>S</b> = Rata-rata Sumatif, <b>SAS</b> = Sumatif Akhir Semester, <b>Akhir</b> = Rata-rata komponen terisi.</small>
    `;
}

// ========================
// 5. ADMINISTRASI PEMBELAJARAN (DOKUMEN)
// ========================
async function initDokumen() {
    const allMapel = await db.mapel.toArray();
    const selMapel = document.getElementById('dok-mapel');
    if (selMapel) {
        selMapel.innerHTML = `<option value="">Semua Mapel / Umum</option>` +
            allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('');
    }
    await loadDokumen();
}

async function tambahDokumen(event) {
    event.preventDefault();
    const kategori = document.getElementById('dok-kategori').value;
    const judul = document.getElementById('dok-judul').value.trim();
    const idMapel = document.getElementById('dok-mapel').value ? Number(document.getElementById('dok-mapel').value) : null;
    const tautan = document.getElementById('dok-tautan').value.trim();

    if (!judul) return;

    await db.dokumen.add({
        kategori: kategori,
        judul: judul,
        id_mapel: idMapel,
        tautan: tautan,
        tanggal_simpan: new Date().toISOString().split('T')[0]
    });

    document.getElementById('dok-judul').value = '';
    document.getElementById('dok-tautan').value = '';
    await loadDokumen();
}

async function loadDokumen() {
    const container = document.getElementById('list-dokumen');
    if (!container) return;

    const list = await db.dokumen.toArray();
    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-3">Belum ada dokumen perangkat ajar tersimpan.</div>`;
        return;
    }

    const allMapel = await db.mapel.toArray();
    const mapelMap = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));

    container.innerHTML = list.map(d => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div class="pe-2">
                <div class="mb-1">
                    <span class="badge bg-primary-subtle text-primary">${d.kategori}</span>
                    <small class="text-muted ms-1">${d.id_mapel ? (mapelMap[d.id_mapel] || '-') : 'Umum'}</small>
                </div>
                <div class="fw-semibold small">${d.judul}</div>
                ${d.tautan ? `<a href="${d.tautan}" target="_blank" rel="noopener" class="small text-decoration-none"><i class="bi bi-link-45deg"></i> Buka Tautan</a>` : ''}
            </div>
            <button class="btn btn-sm btn-outline-danger" onclick="hapusDokumen(${d.id})">
                <i class="bi bi-trash"></i>
            </button>
        </div>
    `).join('');
}

async function hapusDokumen(id) {
    if (!confirm('Hapus catatan dokumen ini?')) return;
    await db.dokumen.delete(id);
    await loadDokumen();
}