// js/jurnal.js
// Logika Input, Edit, Absensi Siswa, Kompresi Foto, Riwayat (+ Filter Kelas & Detail S/I/A) & Hapus Jurnal Mengajar

let fotoJurnalSementara = '';

async function initHalamanJurnal() {
    const inputTgl = document.getElementById('jurnal-tanggal');
    const editId = document.getElementById('jurnal-edit-id');
    if (inputTgl && !inputTgl.value && (!editId || !editId.value)) {
        inputTgl.value = new Date().toISOString().split('T')[0];
    }

    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();

    const selKelas = document.getElementById('jurnal-kelas');
    const selMapel = document.getElementById('jurnal-mapel');
    const filterKelas = document.getElementById('filter-kelas-jurnal');

    if (selKelas) {
        const val = selKelas.value;
        selKelas.innerHTML = allKelas.length
            ? allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('')
            : `<option value="">-- Buat kelas dulu --</option>`;
        if (val && allKelas.some(k => String(k.id) === val)) selKelas.value = val;
    }

    if (filterKelas) {
        const valFilter = filterKelas.value;
        filterKelas.innerHTML = `<option value="">Semua Kelas</option>` +
            allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
        if (valFilter && allKelas.some(k => String(k.id) === valFilter)) filterKelas.value = valFilter;
    }

    if (selMapel) {
        const val = selMapel.value;
        selMapel.innerHTML = allMapel.length
            ? allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('')
            : `<option value="">-- Buat mapel dulu --</option>`;
        if (val && allMapel.some(m => String(m.id) === val)) selMapel.value = val;
    }

    if (!editId || !editId.value) {
        await muatSiswaUntukAbsen();
    }
    await loadRiwayatJurnal();
}

function prosesFotoDokumentasi(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            const maxWidth = 800;
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            fotoJurnalSementara = canvas.toDataURL('image/jpeg', 0.65);

            const wrap = document.getElementById('jurnal-foto-wrap');
            const preview = document.getElementById('jurnal-foto-preview');
            if (preview && wrap) {
                preview.src = fotoJurnalSementara;
                wrap.classList.remove('d-none');
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function hapusFotoSementara() {
    fotoJurnalSementara = '';
    const inputFile = document.getElementById('jurnal-foto');
    const wrap = document.getElementById('jurnal-foto-wrap');
    const preview = document.getElementById('jurnal-foto-preview');
    if (inputFile) inputFile.value = '';
    if (preview) preview.src = '';
    if (wrap) wrap.classList.add('d-none');
}

async function muatSiswaUntukAbsen(mapStatusLama = null) {
    const idKelas = Number(document.getElementById('jurnal-kelas')?.value);
    const container = document.getElementById('list-absen-siswa');
    const infoLabel = document.getElementById('absen-info-jumlah');
    if (!container) return;

    if (!idKelas) {
        container.innerHTML = `<div class="text-center text-muted small py-2">Pilih kelas terlebih dahulu.</div>`;
        if (infoLabel) infoLabel.textContent = '0 siswa';
        return;
    }

    const siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
    siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

    if (infoLabel) infoLabel.textContent = `${siswaList.length} siswa`;

    if (siswaList.length === 0) {
        container.innerHTML = `<div class="text-center text-muted small py-2">Belum ada siswa di kelas ini. Tambahkan di menu Data → Siswa.</div>`;
        return;
    }

    container.innerHTML = siswaList.map((s, i) => {
        const st = mapStatusLama && mapStatusLama[s.id] ? mapStatusLama[s.id] : 'H';
        return `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2 gap-2">
                <div class="small lh-sm">
                    <div class="fw-semibold">${i + 1}. ${s.nama_siswa}</div>
                    <small class="text-muted">${s.nis || s.nisn || '-'}</small>
                </div>
                <div class="btn-group btn-group-sm" role="group">
                    <input type="radio" class="btn-check" name="absen_${s.id}" id="abs_${s.id}_H" value="H" ${st === 'H' ? 'checked' : ''}>
                    <label class="btn btn-outline-success py-0 px-2" for="abs_${s.id}_H">H</label>

                    <input type="radio" class="btn-check" name="absen_${s.id}" id="abs_${s.id}_S" value="S" ${st === 'S' ? 'checked' : ''}>
                    <label class="btn btn-outline-warning py-0 px-2" for="abs_${s.id}_S">S</label>

                    <input type="radio" class="btn-check" name="absen_${s.id}" id="abs_${s.id}_I" value="I" ${st === 'I' ? 'checked' : ''}>
                    <label class="btn btn-outline-info py-0 px-2" for="abs_${s.id}_I">I</label>

                    <input type="radio" class="btn-check" name="absen_${s.id}" id="abs_${s.id}_A" value="A" ${st === 'A' ? 'checked' : ''}>
                    <label class="btn btn-outline-danger py-0 px-2" for="abs_${s.id}_A">A</label>
                </div>
            </div>
        `;
    }).join('');
}

async function simpanJurnalDanAbsen(event) {
    event.preventDefault();

    const editIdEl = document.getElementById('jurnal-edit-id');
    const editId = editIdEl ? Number(editIdEl.value) : 0;

    const idKelas = Number(document.getElementById('jurnal-kelas').value);
    const idMapel = Number(document.getElementById('jurnal-mapel').value);
    const tanggal = document.getElementById('jurnal-tanggal').value;
    const materi = document.getElementById('jurnal-materi').value.trim();
    const statusPelaksanaan = document.getElementById('jurnal-status').value;
    const catatan = document.getElementById('jurnal-catatan').value.trim();

    if (!idKelas || !idMapel || !tanggal || !materi) {
        alert('Lengkapi Tanggal, Kelas, Mata Pelajaran, dan Materi!');
        return;
    }

    const siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();

    let idJurnal = editId;
    const payloadJurnal = {
        tanggal,
        id_kelas: idKelas,
        id_mapel: idMapel,
        materi,
        status_pelaksanaan: statusPelaksanaan,
        catatan,
        dokumentasi: fotoJurnalSementara || ''
    };

    if (editId) {
        await db.jurnal.update(editId, payloadJurnal);
        await db.absensi.where('id_jurnal').equals(editId).delete();
    } else {
        idJurnal = await db.jurnal.add(payloadJurnal);
    }

    const absenBulk = siswaList.map(s => {
        const checked = document.querySelector(`input[name="absen_${s.id}"]:checked`);
        return {
            id_jurnal: idJurnal,
            id_kelas: idKelas,
            id_siswa: s.id,
            status: checked ? checked.value : 'H'
        };
    });

    if (absenBulk.length > 0) {
        await db.absensi.bulkAdd(absenBulk);
    }

    if (editId) {
        alert('Perubahan Jurnal & Absensi berhasil disimpan!');
        batalEditJurnal();
    } else {
        alert('Jurnal & Absensi berhasil disimpan!');
        document.getElementById('jurnal-materi').value = '';
        document.getElementById('jurnal-catatan').value = '';
        hapusFotoSementara();
        await muatSiswaUntukAbsen();
    }

    await loadRiwayatJurnal();
    if (typeof loadDashboard === 'function') loadDashboard();
}

async function editJurnal(id) {
    const j = await db.jurnal.get(id);
    if (!j) return;

    const btnInput = document.getElementById('btn-tab-input-jurnal');
    if (btnInput) new bootstrap.Tab(btnInput).show();

    document.getElementById('jurnal-edit-id').value = j.id;
    document.getElementById('jurnal-tanggal').value = j.tanggal || '';
    document.getElementById('jurnal-kelas').value = String(j.id_kelas);
    document.getElementById('jurnal-mapel').value = String(j.id_mapel);
    document.getElementById('jurnal-materi').value = j.materi || '';
    document.getElementById('jurnal-status').value = j.status_pelaksanaan || 'Terlaksana';
    document.getElementById('jurnal-catatan').value = j.catatan || '';

    if (j.dokumentasi) {
        fotoJurnalSementara = j.dokumentasi;
        document.getElementById('jurnal-foto-preview').src = j.dokumentasi;
        document.getElementById('jurnal-foto-wrap').classList.remove('d-none');
    } else {
        hapusFotoSementara();
    }

    const absenLama = await db.absensi.where('id_jurnal').equals(id).toArray();
    const mapStatus = {};
    absenLama.forEach(a => {
        mapStatus[a.id_siswa] = a.status;
    });
    await muatSiswaUntukAbsen(mapStatus);

    document.getElementById('form-jurnal-title').innerHTML = '<i class="bi bi-pencil-square text-primary me-1"></i> Edit Jurnal & Absensi';
    document.getElementById('btn-simpan-jurnal').innerHTML = '<i class="bi bi-check-circle me-1"></i> Simpan Perubahan';
    document.getElementById('btn-simpan-jurnal').classList.replace('btn-primary', 'btn-warning');
    document.getElementById('btn-batal-edit-jurnal').classList.remove('d-none');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function batalEditJurnal() {
    document.getElementById('jurnal-edit-id').value = '';
    document.getElementById('jurnal-materi').value = '';
    document.getElementById('jurnal-catatan').value = '';
    hapusFotoSementara();

    document.getElementById('form-jurnal-title').innerHTML = '<i class="bi bi-journal-plus text-primary me-1"></i> Informasi Pertemuan';
    document.getElementById('btn-simpan-jurnal').innerHTML = '<i class="bi bi-save me-1"></i> Simpan Jurnal & Absensi';
    document.getElementById('btn-simpan-jurnal').classList.replace('btn-warning', 'btn-primary');
    document.getElementById('btn-batal-edit-jurnal').classList.add('d-none');

    muatSiswaUntukAbsen();
}

function resetFilterKelasJurnal() {
    const sel = document.getElementById('filter-kelas-jurnal');
    if (sel) sel.value = '';
    loadRiwayatJurnal();
}

async function loadRiwayatJurnal() {
    const container = document.getElementById('list-riwayat-jurnal');
    const infoCount = document.getElementById('count-riwayat-jurnal');
    if (!container) return;

    const allKelas = await db.kelas.toArray();
    const filterKelasEl = document.getElementById('filter-kelas-jurnal');

    // Sinkronkan pilihan kelas di filter jika ada kelas baru
    if (filterKelasEl) {
        const valSekarang = filterKelasEl.value;
        filterKelasEl.innerHTML = `<option value="">Semua Kelas</option>` +
            allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
        if (valSekarang && allKelas.some(k => String(k.id) === valSekarang)) {
            filterKelasEl.value = valSekarang;
        }
    }

    const filterKelasId = filterKelasEl?.value ? Number(filterKelasEl.value) : 0;

    let list = await db.jurnal.toArray();
    if (filterKelasId) {
        list = list.filter(j => j.id_kelas === filterKelasId);
    }
    list.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

    if (infoCount) infoCount.textContent = `${list.length} data`;

    if (list.length === 0) {
        const pesan = filterKelasId
            ? 'Belum ada riwayat jurnal untuk kelas yang dipilih.'
            : 'Belum ada riwayat jurnal mengajar.';
        container.innerHTML = `<div class="text-center text-muted small py-3">${pesan}</div>`;
        return;
    }

    const allMapel = await db.mapel.toArray();
    const allSiswa = await db.siswa.toArray();
    const mapKelas = Object.fromEntries(allKelas.map(k => [k.id, k.nama_kelas]));
    const mapMapel = Object.fromEntries(allMapel.map(m => [m.id, m.nama_mapel]));
    const mapSiswa = Object.fromEntries(allSiswa.map(s => [s.id, s.nama_siswa]));

    const allAbsen = await db.absensi.toArray();
    const rekap = {};
    const tidakHadir = {};

    allAbsen.forEach(a => {
        if (!rekap[a.id_jurnal]) rekap[a.id_jurnal] = { H: 0, S: 0, I: 0, A: 0 };
        if (!tidakHadir[a.id_jurnal]) tidakHadir[a.id_jurnal] = { S: [], I: [], A: [] };

        if (rekap[a.id_jurnal][a.status] !== undefined) {
            rekap[a.id_jurnal][a.status]++;
        }
        if (['S', 'I', 'A'].includes(a.status)) {
            tidakHadir[a.id_jurnal][a.status].push(mapSiswa[a.id_siswa] || 'Siswa');
        }
    });

    container.innerHTML = list.map(j => {
        const r = rekap[j.id] || { H: 0, S: 0, I: 0, A: 0 };
        const th = tidakHadir[j.id] || { S: [], I: [], A: [] };

        let detailAbsenHtml = '';
        const listBadges = [];
        if (th.A.length > 0) listBadges.push(`<div class="small text-danger"><b>Alpha (${th.A.length}):</b> ${th.A.join(', ')}</div>`);
        if (th.S.length > 0) listBadges.push(`<div class="small text-warning-emphasis"><b>Sakit (${th.S.length}):</b> ${th.S.join(', ')}</div>`);
        if (th.I.length > 0) listBadges.push(`<div class="small text-info-emphasis"><b>Izin (${th.I.length}):</b> ${th.I.join(', ')}</div>`);

        if (listBadges.length > 0) {
            detailAbsenHtml = `<div class="mt-1 p-2 rounded bg-light border border-light-subtle">${listBadges.join('')}</div>`;
        } else if (r.H > 0) {
            detailAbsenHtml = `<div class="small text-success mt-1"><i class="bi bi-check-all"></i> Semua siswa hadir</div>`;
        }

        return `
            <div class="border-bottom py-2">
                <div class="d-flex justify-content-between align-items-start gap-2">
                    <div class="flex-grow-1">
                        <div class="fw-semibold small text-primary">${j.tanggal} • ${mapKelas[j.id_kelas] || '-'} • ${mapMapel[j.id_mapel] || '-'}</div>
                        <div class="fw-semibold">${j.materi}</div>
                        <div class="small text-muted">Status: ${j.status_pelaksanaan} • H:${r.H} S:${r.S} I:${r.I} A:${r.A}</div>
                        ${detailAbsenHtml}
                        ${j.catatan ? `<div class="small text-muted fst-italic mt-1">Catatan: ${j.catatan}</div>` : ''}
                        ${j.dokumentasi ? `<img src="${j.dokumentasi}" alt="Dokumentasi" class="img-thumbnail mt-2" style="max-height: 90px; object-fit: cover;">` : ''}
                    </div>
                    <div class="d-flex flex-column gap-1">
                        <button class="btn btn-sm btn-outline-primary py-0 px-2" onclick="editJurnal(${j.id})" title="Edit">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="hapusJurnal(${j.id})" title="Hapus">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function hapusJurnal(id) {
    if (!confirm('Hapus jurnal beserta data absensi pertemuan ini?')) return;
    await db.absensi.where('id_jurnal').equals(id).delete();
    await db.jurnal.delete(id);
    if (Number(document.getElementById('jurnal-edit-id')?.value) === id) {
        batalEditJurnal();
    }
    await loadRiwayatJurnal();
    if (typeof loadDashboard === 'function') loadDashboard();
}