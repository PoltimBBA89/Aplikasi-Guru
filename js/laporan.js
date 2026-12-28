// js/laporan.js
// Logika Pratinjau & Cetak Laporan (Jurnal Mengajar, Rekap Kehadiran per Pertemuan, & Jurnal Kegiatan Harian ASN)

async function initHalamanLaporan() {
    const allKelas = await db.kelas.toArray();
    const allMapel = await db.mapel.toArray();

    const optKelas = allKelas.length
        ? allKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('')
        : `<option value="">-- Buat kelas dulu --</option>`;

    const optMapel = allMapel.length
        ? allMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('')
        : `<option value="">-- Buat mapel dulu --</option>`;

    const selKelas = document.getElementById('lap-kelas');
    const selMapel = document.getElementById('lap-mapel');

    if (selKelas) {
        const val = selKelas.value;
        selKelas.innerHTML = optKelas;
        if (val && allKelas.some(k => String(k.id) === val)) selKelas.value = val;
    }

    if (selMapel) {
        const val = selMapel.value;
        selMapel.innerHTML = optMapel;
        if (val && allMapel.some(m => String(m.id) === val)) selMapel.value = val;
    }

    toggleOpsiFotoLaporan();
}

function toggleOpsiFotoLaporan() {
    const jenis = document.getElementById('lap-jenis')?.value;
    const wrapFoto = document.getElementById('wrap-opsi-foto-laporan');
    const wrapKelas = document.getElementById('wrap-lap-kelas');
    const wrapMapel = document.getElementById('wrap-lap-mapel');

    if (wrapFoto) {
        if (jenis === 'jurnal' || jenis === 'asn') {
            wrapFoto.classList.remove('d-none');
        } else {
            wrapFoto.classList.add('d-none');
        }
    }

    if (wrapKelas && wrapMapel) {
        if (jenis === 'asn') {
            wrapKelas.classList.add('d-none');
            wrapMapel.classList.add('d-none');
        } else {
            wrapKelas.classList.remove('d-none');
            wrapMapel.classList.remove('d-none');
        }
    }
}

function formatTanggalIndo(tglStr) {
    if (!tglStr) return '-';
    const parts = tglStr.split('-');
    if (parts.length !== 3) return tglStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTanggalPendek(tglStr) {
    if (!tglStr) return '-';
    const parts = tglStr.split('-');
    if (parts.length !== 3) return tglStr;
    return `${parts[2]}/${parts[1]}`;
}

function getLabelPeriode(tglMulai, tglSelesai) {
    if (tglMulai && tglSelesai) return `${formatTanggalIndo(tglMulai)} s.d. ${formatTanggalIndo(tglSelesai)}`;
    if (tglMulai) return `Mulai ${formatTanggalIndo(tglMulai)}`;
    if (tglSelesai) return `Sampai ${formatTanggalIndo(tglSelesai)}`;
    return 'Semua Periode';
}

function getLabelBulanTahun(tglMulai, tglSelesai) {
    const ref = tglMulai || tglSelesai;
    if (!ref) {
        return new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }
    const d = new Date(ref + 'T00:00:00');
    if (isNaN(d.getTime())) return getLabelPeriode(tglMulai, tglSelesai);
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

async function tampilkanPratinjauLaporan() {
    const jenis = document.getElementById('lap-jenis').value;
    const idKelas = Number(document.getElementById('lap-kelas').value);
    const idMapel = Number(document.getElementById('lap-mapel').value);
    const tglMulai = document.getElementById('lap-mulai').value;
    const tglSelesai = document.getElementById('lap-selesai').value;
    const sertakanFoto = document.getElementById('lap-sertakan-foto').checked;

    const previewCard = document.getElementById('laporan-preview-card');
    const printArea = document.getElementById('print-area');

    if (jenis !== 'asn' && (!idKelas || !idMapel)) {
        alert('Pilih Kelas dan Mata Pelajaran terlebih dahulu!');
        return;
    }

    const profil = (await db.pengaturan.get('profil')) || {};
    const namaSekolah = profil.nama_sekolah || 'Sekolah';
    const namaGuru = profil.nama_guru || '-';
    const nipGuru = profil.nip_guru || '-';
    const namaKS = profil.nama_ks || '___________________________';
    const nipKS = profil.nip_ks || '______________________';
    const pangkatKS = profil.pangkat_ks || '';
    const ta = profil.tahun_ajaran || '-';
    const semester = profil.semester || '-';
    const periodeLabel = getLabelPeriode(tglMulai, tglSelesai);

    const tglCetak = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    const blokTandaTangan = `
        <div class="row mt-4 pt-2" style="font-size: 12px; page-break-inside: avoid;">
            <div class="col-6 text-center">
                <div>Mengetahui,</div>
                <div>Kepala Sekolah</div>
                <div style="height: 55px;"></div>
                <div class="fw-bold ${profil.nama_ks ? 'text-decoration-underline' : ''}">${namaKS}</div>
                ${pangkatKS ? `<div>${pangkatKS}</div>` : ''}
                <div>NIP. ${nipKS}</div>
            </div>
            <div class="col-6 text-center">
                <div>${tglCetak}</div>
                <div>Guru Mata Pelajaran</div>
                <div style="height: 55px;"></div>
                <div class="fw-bold text-decoration-underline">${namaGuru}</div>
                <div>NIP. ${nipGuru}</div>
            </div>
        </div>
    `;

    document.body.classList.remove('print-landscape', 'print-portrait');

    // === 1. LAPORAN JURNAL KEGIATAN HARIAN ASN ===
    if (jenis === 'asn') {
        document.body.classList.add('print-landscape');

        let listAsn = await db.kegiatan_asn.toArray();
        if (tglMulai) listAsn = listAsn.filter(k => k.tanggal >= tglMulai);
        if (tglSelesai) listAsn = listAsn.filter(k => k.tanggal <= tglSelesai);
        listAsn.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || (a.waktu_mulai || '').localeCompare(b.waktu_mulai || '') || a.id - b.id);

        const labelPeriodeASN = (tglMulai && tglSelesai && tglMulai.slice(0, 7) !== tglSelesai.slice(0, 7))
            ? periodeLabel
            : getLabelBulanTahun(tglMulai, tglSelesai);

        let rowsHtml = '';
        if (listAsn.length === 0) {
            rowsHtml = `<tr><td colspan="${sertakanFoto ? 9 : 8}" class="text-center text-muted py-3">Tidak ada catatan kegiatan ASN pada periode ini.</td></tr>`;
        } else {
            rowsHtml = listAsn.map((k, idx) => {
                const hariTgl = formatHariTanggalIndo(k.tanggal);
                const waktu = `${k.waktu_mulai || '-'} - ${k.waktu_selesai || '-'}`;
                const fotoTd = sertakanFoto
                    ? `<td class="text-center">${k.dokumentasi ? `<img src="${k.dokumentasi}" style="max-width:105px; max-height:70px; object-fit:cover; border-radius:3px;">` : '-'}</td>`
                    : '';
                return `
                    <tr>
                        <td class="text-center">${idx + 1}</td>
                        <td class="text-center">${hariTgl}</td>
                        <td class="text-center text-nowrap">${waktu}</td>
                        <td>${k.tempat || '-'}</td>
                        <td>${k.uraian || '-'}</td>
                        <td>${k.hasil || '-'}</td>
                        <td>${k.refleksi || '-'}</td>
                        <td>${k.tindak_lanjut || '-'}</td>
                        ${fotoTd}
                    </tr>
                `;
            }).join('');
        }

        printArea.innerHTML = `
            <div class="text-center mb-2">
                <h5 class="fw-bold mb-0 text-uppercase" style="letter-spacing: 0.3px;">Jurnal Kegiatan Harian Aparatur Sipil Negara (ASN)</h5>
                <div class="fw-semibold small text-uppercase">Lingkup Dinas Pendidikan dan Kebudayaan Prov. Sulawesi Tenggara</div>
            </div>
            <table class="table table-borderless table-sm mx-auto mb-2" style="font-size: 12px; max-width: 460px;">
                <tr>
                    <td style="width: 145px;">Satuan Pendidikan</td><td style="width: 10px;">:</td><td>${namaSekolah}</td>
                </tr>
                <tr>
                    <td class="align-top">Nama ASN (Guru)</td><td class="align-top">:</td>
                    <td>
                        <div class="fw-bold">${namaGuru}</div>
                        <div>NIP. ${nipGuru}</div>
                    </td>
                </tr>
                <tr>
                    <td>Periode</td><td>:</td><td>${labelPeriodeASN}</td>
                </tr>
            </table>
            <table class="table table-bordered table-sm align-middle" style="font-size: 11px; border-color: #333;">
                <thead class="text-center align-middle" style="background-color: #f8cbad;">
                    <tr>
                        <th style="width: 30px;">No</th>
                        <th style="width: 105px;">Hari,<br>Tanggal</th>
                        <th style="width: 85px;">Waktu<br>(WITA)</th>
                        <th style="width: 95px;">Tempat<br>Kegiatan</th>
                        <th>Uraian Kegiatan</th>
                        <th>Catatan/<br>Hasil Kegiatan</th>
                        <th>Refleksi</th>
                        <th>Tindak Lanjut</th>
                        ${sertakanFoto ? '<th style="width: 120px;">Dokumentasi<br>Kegiatan</th>' : ''}
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
            ${blokTandaTangan}
        `;

        previewCard.classList.remove('d-none');
        previewCard.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    const kelasObj = await db.kelas.get(idKelas);
    const mapelObj = await db.mapel.get(idMapel);
    const namaKelas = kelasObj ? kelasObj.nama_kelas : '-';
    const namaMapel = mapelObj ? mapelObj.nama_mapel : '-';

    let jurnalList = (await db.jurnal.where('id_kelas').equals(idKelas).toArray())
        .filter(j => j.id_mapel === idMapel);

    if (tglMulai) jurnalList = jurnalList.filter(j => j.tanggal >= tglMulai);
    if (tglSelesai) jurnalList = jurnalList.filter(j => j.tanggal <= tglSelesai);
    jurnalList.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || a.id - b.id);

    // === 2. LAPORAN JURNAL MENGAJAR GURU ===
    if (jenis === 'jurnal') {
        document.body.classList.add('print-landscape');
        const allAbsen = await db.absensi.toArray();
        const rekapMap = {};
        allAbsen.forEach(a => {
            if (!rekapMap[a.id_jurnal]) rekapMap[a.id_jurnal] = { H: 0, S: 0, I: 0, A: 0 };
            if (rekapMap[a.id_jurnal][a.status] !== undefined) {
                rekapMap[a.id_jurnal][a.status]++;
            }
        });

        let rowsHtml = '';
        if (jurnalList.length === 0) {
            rowsHtml = `<tr><td colspan="${sertakanFoto ? 6 : 5}" class="text-center text-muted py-3">Tidak ada data jurnal pada periode ini.</td></tr>`;
        } else {
            rowsHtml = jurnalList.map((j, idx) => {
                const r = rekapMap[j.id] || { H: 0, S: 0, I: 0, A: 0 };
                const statusCatatan = `<div><b>${j.status_pelaksanaan}</b></div>${j.catatan ? `<div class="small text-muted">${j.catatan}</div>` : ''}`;
                const fotoTd = sertakanFoto
                    ? `<td class="text-center">${j.dokumentasi ? `<img src="${j.dokumentasi}" style="max-width:95px; max-height:65px; object-fit:cover; border-radius:4px;">` : '-'}</td>`
                    : '';
                return `
                    <tr>
                        <td class="text-center">${idx + 1}</td>
                        <td class="text-center text-nowrap">${formatTanggalIndo(j.tanggal)}</td>
                        <td>${j.materi}</td>
                        <td class="text-center text-nowrap">H:${r.H} | S:${r.S} | I:${r.I} | A:${r.A}</td>
                        <td>${statusCatatan}</td>
                        ${fotoTd}
                    </tr>
                `;
            }).join('');
        }

        printArea.innerHTML = `
            <div class="text-center mb-3 border-bottom border-2 border-dark pb-2">
                <h5 class="fw-bold mb-0 text-uppercase">Jurnal Mengajar Guru</h5>
                <div class="fw-semibold">${namaSekolah}</div>
            </div>
            <table class="table table-borderless table-sm mb-2" style="font-size: 12px;">
                <tr>
                    <td style="width: 140px;">Nama Guru</td><td style="width: 10px;">:</td><td><b>${namaGuru}</b></td>
                    <td style="width: 130px;">Mata Pelajaran</td><td style="width: 10px;">:</td><td><b>${namaMapel}</b></td>
                </tr>
                <tr>
                    <td>NIP / NUPTK</td><td>:</td><td>${nipGuru}</td>
                    <td>Kelas</td><td>:</td><td><b>${namaKelas}</b></td>
                </tr>
                <tr>
                    <td>TA / Semester</td><td>:</td><td>${ta} / ${semester}</td>
                    <td>Periode</td><td>:</td><td>${periodeLabel} (${jurnalList.length} Pertemuan)</td>
                </tr>
            </table>
            <table class="table table-bordered table-sm align-middle" style="font-size: 11.5px; border-color: #333;">
                <thead class="table-light text-center">
                    <tr>
                        <th style="width: 35px;">No</th>
                        <th style="width: 90px;">Tanggal</th>
                        <th>Materi / Tujuan Pembelajaran</th>
                        <th style="width: 135px;">Kehadiran (H/S/I/A)</th>
                        <th style="width: 150px;">Status & Catatan</th>
                        ${sertakanFoto ? '<th style="width: 110px;">Dokumentasi</th>' : ''}
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
            ${blokTandaTangan}
        `;
    } else {
        // === 3. REKAPITULASI KEHADIRAN SISWA (+ Rincian per Pertemuan) ===
        document.body.classList.add('print-landscape');

        let siswaList = await db.siswa.where('id_kelas').equals(idKelas).toArray();
        siswaList.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

        const totalPertemuan = jurnalList.length;
        const idJurnalSet = new Set(jurnalList.map(j => j.id));

        const allAbsen = await db.absensi.where('id_kelas').equals(idKelas).toArray();
        const absenRelevan = allAbsen.filter(a => idJurnalSet.has(a.id_jurnal));

        const rekapSiswa = {};
        const statusPerPertemuan = {}; // statusPerPertemuan[id_siswa][id_jurnal] = 'H'|'S'|'I'|'A'

        siswaList.forEach(s => {
            rekapSiswa[s.id] = { H: 0, S: 0, I: 0, A: 0 };
            statusPerPertemuan[s.id] = {};
        });

        absenRelevan.forEach(a => {
            if (rekapSiswa[a.id_siswa] && rekapSiswa[a.id_siswa][a.status] !== undefined) {
                rekapSiswa[a.id_siswa][a.status]++;
                statusPerPertemuan[a.id_siswa][a.id_jurnal] = a.status;
            }
        });

        // Header kolom setiap pertemuan (misal: P1 / 12/09)
        const headerPertemuanTh = jurnalList.map((j, i) => `
            <th style="min-width: 34px; font-size: 9.5px; line-height: 1.15;">
                P${i + 1}<br><span class="fw-normal">${formatTanggalPendek(j.tanggal)}</span>
            </th>
        `).join('');

        let totalH = 0, totalS = 0, totalI = 0, totalA = 0, sumPersen = 0;

        let rowsHtml = '';
        if (siswaList.length === 0) {
            rowsHtml = `<tr><td colspan="${9 + totalPertemuan}" class="text-center text-muted py-3">Belum ada data siswa di kelas ini.</td></tr>`;
        } else {
            rowsHtml = siswaList.map((s, idx) => {
                const r = rekapSiswa[s.id];
                const persen = totalPertemuan > 0 ? Math.round((r.H / totalPertemuan) * 100) : 0;
                totalH += r.H;
                totalS += r.S;
                totalI += r.I;
                totalA += r.A;
                sumPersen += persen;

                const selPertemuanTd = jurnalList.map(j => {
                    const st = statusPerPertemuan[s.id][j.id] || '-';
                    let warna = '';
                    if (st === 'A') warna = 'text-danger fw-bold';
                    else if (st === 'S') warna = 'text-warning-emphasis fw-bold';
                    else if (st === 'I') warna = 'text-info-emphasis fw-bold';
                    return `<td class="text-center ${warna}" style="font-size: 10px;">${st}</td>`;
                }).join('');

                return `
                    <tr>
                        <td class="text-center">${idx + 1}</td>
                        <td class="text-center text-nowrap">${s.nis || s.nisn || '-'}</td>
                        <td class="text-nowrap">${s.nama_siswa}</td>
                        <td class="text-center">${s.jenis_kelamin || '-'}</td>
                        ${selPertemuanTd}
                        <td class="text-center fw-semibold">${totalPertemuan}</td>
                        <td class="text-center">${r.H}</td>
                        <td class="text-center">${r.S}</td>
                        <td class="text-center">${r.I}</td>
                        <td class="text-center">${r.A}</td>
                        <td class="text-center fw-bold">${totalPertemuan > 0 ? persen + '%' : '-'}</td>
                    </tr>
                `;
            }).join('');

            const rataPersenKelas = totalPertemuan > 0 ? Math.round(sumPersen / siswaList.length) + '%' : '-';
            rowsHtml += `
                <tr class="table-light fw-bold">
                    <td colspan="${4 + totalPertemuan}" class="text-end">Total / Rata-rata Kelas</td>
                    <td class="text-center">${totalPertemuan}</td>
                    <td class="text-center">${totalH}</td>
                    <td class="text-center">${totalS}</td>
                    <td class="text-center">${totalI}</td>
                    <td class="text-center">${totalA}</td>
                    <td class="text-center">${rataPersenKelas}</td>
                </tr>
            `;
        }

        printArea.innerHTML = `
            <div class="text-center mb-3 border-bottom border-2 border-dark pb-2">
                <h5 class="fw-bold mb-0 text-uppercase">Rekapitulasi Kehadiran Siswa per Pertemuan</h5>
                <div class="fw-semibold">${namaSekolah}</div>
            </div>
            <table class="table table-borderless table-sm mb-2" style="font-size: 12px;">
                <tr>
                    <td style="width: 130px;">Mata Pelajaran</td><td style="width: 10px;">:</td><td><b>${namaMapel}</b></td>
                    <td style="width: 130px;">TA / Semester</td><td style="width: 10px;">:</td><td>${ta} / ${semester}</td>
                </tr>
                <tr>
                    <td>Kelas</td><td>:</td><td><b>${namaKelas}</b></td>
                    <td>Periode</td><td>:</td><td>${periodeLabel}</td>
                </tr>
                <tr>
                    <td>Guru Pengampu</td><td>:</td><td>${namaGuru}</td>
                    <td>Total Pertemuan</td><td>:</td><td><b>${totalPertemuan} Pertemuan</b></td>
                </tr>
            </table>
            <div class="table-responsive">
                <table class="table table-bordered table-sm align-middle" style="font-size: 10.5px; border-color: #333;">
                    <thead class="table-light text-center align-middle">
                        <tr>
                            <th rowspan="2" style="width: 28px;">No</th>
                            <th rowspan="2" style="width: 85px;">NISN/NIS</th>
                            <th rowspan="2">Nama Siswa</th>
                            <th rowspan="2" style="width: 32px;">L/P</th>
                            ${totalPertemuan > 0 ? `<th colspan="${totalPertemuan}">Rincian Kehadiran per Pertemuan</th>` : ''}
                            <th rowspan="2" style="width: 48px;">Jml<br>Ptm</th>
                            <th colspan="4">Total</th>
                            <th rowspan="2" style="width: 50px;">%<br>Hadir</th>
                        </tr>
                        <tr>
                            ${headerPertemuanTh}
                            <th style="width: 28px;">H</th>
                            <th style="width: 28px;">S</th>
                            <th style="width: 28px;">I</th>
                            <th style="width: 28px;">A</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
            <div class="small text-muted mb-2" style="font-size: 10.5px;">
                Keterangan: <b>H</b> = Hadir, <b>S</b> = Sakit, <b>I</b> = Izin, <b>A</b> = Alpha. Persentase hadir dihitung dari (H ÷ Jml Pertemuan) × 100%.
            </div>
            ${blokTandaTangan}
        `;
    }

    previewCard.classList.remove('d-none');
    previewCard.scrollIntoView({ behavior: 'smooth' });
}

function cetakLaporan() {
    window.print();
}