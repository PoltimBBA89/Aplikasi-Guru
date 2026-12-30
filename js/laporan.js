// js/laporan.js - Modul Pratinjau & Cetak PDF Laporan

async function initHalamanLaporan() {
    const daftarKelas = await db.kelas.toArray();
    const daftarMapel = await db.mapel.toArray();

    const selKelas = document.getElementById('lap-kelas');
    const selMapel = document.getElementById('lap-mapel');

    const prevKelas = selKelas ? selKelas.value : '';
    const prevMapel = selMapel ? selMapel.value : '';

    if (selKelas) {
        selKelas.innerHTML = '<option value="">Semua Kelas</option>' +
            daftarKelas.map(k => `<option value="${k.id}">${k.nama_kelas}</option>`).join('');
        if (prevKelas) selKelas.value = prevKelas;
    }

    if (selMapel) {
        selMapel.innerHTML = '<option value="">Semua Mapel</option>' +
            daftarMapel.map(m => `<option value="${m.id}">${m.nama_mapel}</option>`).join('');
        if (prevMapel) selMapel.value = prevMapel;
    }

    toggleOpsiFotoLaporan();
}

function toggleOpsiFotoLaporan() {
    const jenis = document.getElementById('lap-jenis')?.value;
    const wrapKelas = document.getElementById('wrap-lap-kelas');
    const wrapMapel = document.getElementById('wrap-lap-mapel');
    const wrapFoto = document.getElementById('wrap-opsi-foto-laporan');

    if (jenis === 'asn') {
        if (wrapKelas) wrapKelas.classList.add('d-none');
        if (wrapMapel) wrapMapel.classList.add('d-none');
        if (wrapFoto) wrapFoto.classList.remove('d-none');
    } else if (jenis === 'rekap') {
        if (wrapKelas) wrapKelas.classList.remove('d-none');
        if (wrapMapel) wrapMapel.classList.remove('d-none');
        if (wrapFoto) wrapFoto.classList.add('d-none');
    } else {
        if (wrapKelas) wrapKelas.classList.remove('d-none');
        if (wrapMapel) wrapMapel.classList.remove('d-none');
        if (wrapFoto) wrapFoto.classList.remove('d-none');
    }
}

function formatTanggalIndo(tglStr) {
    if (!tglStr) return '-';
    const parts = tglStr.split('-');
    if (parts.length !== 3) return tglStr;
    const bulan = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const bIdx = parseInt(parts[1], 10) - 1;
    return `${parseInt(parts[2], 10)} ${bulan[bIdx] || parts[1]} ${parts[0]}`;
}

function formatHariTanggalIndo(tglStr) {
    if (!tglStr) return '-';
    const d = new Date(tglStr + 'T00:00:00');
    if (isNaN(d.getTime())) return formatTanggalIndo(tglStr);
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return `${hari[d.getDay()]},<br>${formatTanggalIndo(tglStr)}`;
}

function formatPeriodeBulanTahun(tglMulai, tglSelesai, data) {
    const bulan = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const ambilBulanTahun = str => {
        if (!str) return null;
        const p = str.split('-');
        if (p.length !== 3) return null;
        return `${bulan[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
    };

    if (tglMulai && tglSelesai) {
        const b1 = ambilBulanTahun(tglMulai);
        const b2 = ambilBulanTahun(tglSelesai);
        if (b1 && b2) return b1 === b2 ? b1 : `${b1} - ${b2}`;
    }
    if (tglMulai) return ambilBulanTahun(tglMulai) || formatTanggalIndo(tglMulai);
    if (tglSelesai) return ambilBulanTahun(tglSelesai) || formatTanggalIndo(tglSelesai);
    if (Array.isArray(data) && data.length > 0 && data[0].tanggal) {
        return ambilBulanTahun(data[0].tanggal) || '-';
    }
    return new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function formatTanggalSingkat(tglStr) {
    if (!tglStr) return '-';
    const parts = tglStr.split('-');
    if (parts.length !== 3) return tglStr;
    const yy = parts[0].slice(-2);
    return `${parts[2]}/${parts[1]}/${yy}`;
}

function buatBlokTandaTangan(profil, jabatanGuru = 'Guru Mata Pelajaran') {
    const tglCetak = new Date().toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric'
    });
    const tempatTtd = (profil?.tempat_ttd || 'Bombana').trim();
    const ksNama = profil?.nama_ks || '_________________________';
    const ksNip = profil?.nip_ks ? `NIP. ${profil.nip_ks}` : 'NIP. -';
    const ksPangkat = profil?.pangkat_ks || '';
    const guruNama = profil?.nama_guru || '_________________________';
    const guruNip = profil?.nip_guru ? `NIP. ${profil.nip_guru}` : 'NIP. -';

    return `
    <div style="margin-top: 24px; display: flex; justify-content: space-between; font-size: 11px; page-break-inside: avoid;">
        <div style="width: 45%; text-align: center;">
            <div>Mengetahui,</div>
            <div>Kepala Sekolah</div>
            <div style="height: 55px;"></div>
            <div style="font-weight: bold; text-decoration: underline;">${ksNama}</div>
            ${ksPangkat ? `<div>${ksPangkat}</div>` : ''}
            <div>${ksNip}</div>
        </div>
        <div style="width: 45%; text-align: center;">
            <div>${tempatTtd}, ${tglCetak}</div>
            <div>${jabatanGuru}</div>
            <div style="height: 55px;"></div>
            <div style="font-weight: bold; text-decoration: underline;">${guruNama}</div>
            <div>${guruNip}</div>
        </div>
    </div>`;
}

async function tampilkanPratinjauLaporan() {
    const jenis = document.getElementById('lap-jenis').value;
    const kelasId = document.getElementById('lap-kelas').value;
    const mapelId = document.getElementById('lap-mapel').value;
    const tglMulai = document.getElementById('lap-mulai').value;
    const tglSelesai = document.getElementById('lap-selesai').value;
    const sertakanFoto = document.getElementById('lap-sertakan-foto').checked;

    const profil = (await db.pengaturan.get('profil')) || {};
    const printArea = document.getElementById('print-area');
    const previewCard = document.getElementById('laporan-preview-card');

    if (jenis === 'jurnal') {
        printArea.innerHTML = await renderLaporanJurnal(profil, kelasId, mapelId, tglMulai, tglSelesai, sertakanFoto);
    } else if (jenis === 'rekap') {
        printArea.innerHTML = await renderLaporanRekapAbsen(profil, kelasId, mapelId, tglMulai, tglSelesai);
    } else if (jenis === 'asn') {
        printArea.innerHTML = await renderLaporanASN(profil, tglMulai, tglSelesai, sertakanFoto);
    }

    previewCard.classList.remove('d-none');
    previewCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function renderLaporanJurnal(profil, kelasId, mapelId, tglMulai, tglSelesai, sertakanFoto) {
    const [semuaJurnal, semuaKelas, semuaMapel, semuaAbsen] = await Promise.all([
        db.jurnal.toArray(),
        db.kelas.toArray(),
        db.mapel.toArray(),
        db.absensi.toArray()
    ]);

    const mapKelas = Object.fromEntries(semuaKelas.map(k => [k.id, k.nama_kelas]));
    const mapMapel = Object.fromEntries(semuaMapel.map(m => [m.id, m.nama_mapel]));

    let data = semuaJurnal.filter(j => {
        if (kelasId && String(j.id_kelas) !== String(kelasId)) return false;
        if (mapelId && String(j.id_mapel) !== String(mapelId)) return false;
        if (tglMulai && j.tanggal < tglMulai) return false;
        if (tglSelesai && j.tanggal > tglSelesai) return false;
        return true;
    });

    data.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || a.id - b.id);

    const rows = data.map((j, idx) => {
        const abs = semuaAbsen.filter(a => a.id_jurnal === j.id);
        const h = abs.filter(a => a.status === 'H').length;
        const s = abs.filter(a => a.status === 'S').length;
        const i = abs.filter(a => a.status === 'I').length;
        const a = abs.filter(a => a.status === 'A').length;

        return `
        <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="white-space:nowrap;">${formatTanggalIndo(j.tanggal)}</td>
            <td style="text-align:center;">${mapKelas[j.id_kelas] || '-'}</td>
            <td>${mapMapel[j.id_mapel] || '-'}</td>
            <td>${j.tujuan_pembelajaran || '-'}</td>
            <td>${j.materi || '-'}</td>
            <td style="text-align:center; white-space:nowrap;">H:${h} S:${s} I:${i} A:${a}</td>
            <td style="text-align:center;">${j.status || 'Terlaksana'}</td>
            <td>${j.catatan || '-'}</td>
            ${sertakanFoto ? `<td style="text-align:center;">${j.foto ? `<img src="${j.foto}" style="max-width:90px; max-height:65px; object-fit:cover;">` : '-'}</td>` : ''}
        </tr>`;
    }).join('');

    return `
    <div style="font-family: Arial, sans-serif; color: #000;">
        <div style="text-align: center; margin-bottom: 12px;">
            <h5 style="margin: 0; font-weight: bold; text-transform: uppercase;">Jurnal Mengajar Guru</h5>
            <div style="font-size: 12px; font-weight: bold;">${profil.nama_sekolah || '-'}</div>
            <div style="font-size: 11px;">Tahun Ajaran ${profil.tahun_ajaran || '-'} • Semester ${profil.semester || '-'}</div>
        </div>
        <div style="font-size: 11px; margin-bottom: 8px; display: flex; justify-content: space-between;">
            <div>
                <strong>Nama Guru:</strong> ${profil.nama_guru || '-'}<br>
                <strong>NIP / NUPTK:</strong> ${profil.nip_guru || '-'}
            </div>
            <div style="text-align: right;">
                <strong>Kelas:</strong> ${kelasId ? (mapKelas[kelasId] || '-') : 'Semua Kelas'}<br>
                <strong>Mapel:</strong> ${mapMapel[mapelId] ? mapMapel[mapelId] : 'Semua Mapel'}
            </div>
        </div>
        <div class="table-responsive">
            <table border="1" cellspacing="0" cellpadding="4" style="width: 100%; border-collapse: collapse; font-size: 10px;">
                <thead style="background-color: #dbeafe;">
                    <tr style="text-align: center;">
                        <th>No</th>
                        <th>Tanggal</th>
                        <th>Kelas</th>
                        <th>Mata Pelajaran</th>
                        <th>Tujuan Pembelajaran</th>
                        <th>Materi Pokok / Sub Materi</th>
                        <th>Kehadiran</th>
                        <th>Status</th>
                        <th>Catatan</th>
                        ${sertakanFoto ? '<th>Dokumentasi</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${rows || `<tr><td colspan="${sertakanFoto ? 10 : 9}" style="text-align:center; padding:12px;">Tidak ada data jurnal pada filter yang dipilih.</td></tr>`}
                </tbody>
            </table>
        </div>
        ${buatBlokTandaTangan(profil, 'Guru Mata Pelajaran')}
    </div>`;
}

async function renderLaporanRekapAbsen(profil, kelasId, mapelId, tglMulai, tglSelesai) {
    if (!kelasId) {
        return '<div class="alert alert-warning small mb-0">Silakan pilih <strong>Kelas</strong> terlebih dahulu untuk menampilkan Rekapitulasi Kehadiran Siswa.</div>';
    }

    const [kelasObj, siswaList, semuaJurnal, semuaAbsen, semuaMapel] = await Promise.all([
        db.kelas.get(Number(kelasId)),
        db.siswa.where('id_kelas').equals(Number(kelasId)).sortBy('nama_siswa'),
        db.jurnal.where('id_kelas').equals(Number(kelasId)).toArray(),
        db.absensi.where('id_kelas').equals(Number(kelasId)).toArray(),
        db.mapel.toArray()
    ]);

    const mapMapel = Object.fromEntries(semuaMapel.map(m => [m.id, m.nama_mapel]));

    let jurnalList = semuaJurnal.filter(j => {
        if (mapelId && String(j.id_mapel) !== String(mapelId)) return false;
        if (tglMulai && j.tanggal < tglMulai) return false;
        if (tglSelesai && j.tanggal > tglSelesai) return false;
        return true;
    });
    jurnalList.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || a.id - b.id);

    // Header tanggal vertikal agar kolom ringkas saat pertemuan banyak
    const headerPertemuan = jurnalList.map(j => {
        return `
        <th style="width: 24px; min-width: 22px; padding: 6px 2px; vertical-align: middle; text-align: center;">
            <div style="writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; font-size: 9px; line-height: 1; margin: 0 auto;">
                ${formatTanggalSingkat(j.tanggal)}
            </div>
        </th>`;
    }).join('');

    const rows = siswaList.map((s, idx) => {
        let h = 0, sk = 0, iz = 0, al = 0;
        const selPertemuan = jurnalList.map(j => {
            const found = semuaAbsen.find(a => a.id_jurnal === j.id && a.id_siswa === s.id);
            const st = found ? found.status : '-';
            if (st === 'H') h++;
            if (st === 'S') sk++;
            if (st === 'I') iz++;
            if (st === 'A') al++;
            return `<td style="text-align:center; padding: 3px 2px; width: 24px;">${st}</td>`;
        }).join('');

        return `
        <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="white-space:nowrap;">${s.nisn || s.nis || '-'}</td>
            <td style="white-space:nowrap;">${s.nama_siswa || '-'}</td>
            <td style="text-align:center;">${jurnalList.length}</td>
            ${jurnalList.length > 0 ? selPertemuan : '<td style="text-align:center;">-</td>'}
            <td style="text-align:center; font-weight:bold;">${h}</td>
            <td style="text-align:center;">${sk}</td>
            <td style="text-align:center;">${iz}</td>
            <td style="text-align:center; color:${al > 0 ? '#dc2626' : '#000'}; font-weight:${al > 0 ? 'bold' : 'normal'};">${al}</td>
        </tr>`;
    }).join('');

    return `
    <div style="font-family: Arial, sans-serif; color: #000;">
        <div style="text-align: center; margin-bottom: 12px;">
            <h5 style="margin: 0; font-weight: bold; text-transform: uppercase;">Rekapitulasi Kehadiran Siswa</h5>
            <div style="font-size: 12px; font-weight: bold;">${profil.nama_sekolah || '-'}</div>
            <div style="font-size: 11px;">Kelas: ${kelasObj?.nama_kelas || '-'} • Mapel: ${mapelId ? (mapMapel[mapelId] || '-') : 'Semua Mapel'} • TA ${profil.tahun_ajaran || '-'} (${profil.semester || '-'})</div>
        </div>
        <div class="table-responsive">
            <table border="1" cellspacing="0" cellpadding="3" style="width: 100%; border-collapse: collapse; font-size: 10px;">
                <thead style="background-color: #dbeafe;">
                    <tr style="text-align: center;">
                        <th rowspan="2">No</th>
                        <th rowspan="2">NISN/NIS</th>
                        <th rowspan="2">Nama Siswa</th>
                        <th rowspan="2">Jumlah<br>Pertemuan</th>
                        <th colspan="${Math.max(jurnalList.length, 1)}">Tanggal Pertemuan</th>
                        <th colspan="4">Jumlah Kehadiran</th>
                    </tr>
                    <tr style="text-align: center;">
                        ${jurnalList.length > 0 ? headerPertemuan : '<th>-</th>'}
                        <th style="width:24px;">H</th>
                        <th style="width:24px;">S</th>
                        <th style="width:24px;">I</th>
                        <th style="width:24px;">A</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows || `<tr><td colspan="${Math.max(jurnalList.length, 1) + 8}" style="text-align:center; padding:12px;">Belum ada data siswa di kelas ini.</td></tr>`}
                </tbody>
            </table>
        </div>
        ${buatBlokTandaTangan(profil, 'Guru Mata Pelajaran')}
    </div>`;
}

async function renderLaporanASN(profil, tglMulai, tglSelesai, sertakanFoto) {
    let data = await db.kegiatan_asn.toArray();
    data = data.filter(item => {
        if (tglMulai && item.tanggal < tglMulai) return false;
        if (tglSelesai && item.tanggal > tglSelesai) return false;
        return true;
    });
    data.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || (a.waktu_mulai || '').localeCompare(b.waktu_mulai || ''));

    const periodeText = formatPeriodeBulanTahun(tglMulai, tglSelesai, data);

    const rows = data.map((k, idx) => {
        const fotoSrc = k.dokumentasi || k.foto || '';
        return `
        <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="white-space:nowrap;">${formatHariTanggalIndo(k.tanggal)}</td>
            <td style="text-align:center; white-space:nowrap;">${k.waktu_mulai || '-'} - ${k.waktu_selesai || '-'}</td>
            <td>${k.tempat || '-'}</td>
            <td>${k.uraian || '-'}</td>
            <td>${k.hasil || '-'}</td>
            <td>${k.refleksi || '-'}</td>
            <td>${k.tindak_lanjut || '-'}</td>
            ${sertakanFoto ? `<td style="text-align:center;">${fotoSrc ? `<img src="${fotoSrc}" style="max-width:110px; max-height:75px; object-fit:cover;">` : '-'}</td>` : ''}
        </tr>`;
    }).join('');

    return `
    <div style="font-family: Arial, sans-serif; color: #000;">
        <div style="text-align: center; margin-bottom: 10px;">
            <div style="font-size: 14px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.3px;">
                JURNAL KEGIATAN HARIAN APARATUR SIPIL NEGARA (ASN)
            </div>
            <div style="font-size: 11px; font-weight: bold; text-transform: uppercase;">
                LINGKUP DINAS PENDIDIKAN DAN KEBUDAYAAN PROV. SULAWESI TENGGARA
            </div>
        </div>
        <div style="display: flex; justify-content: center; margin-bottom: 10px;">
            <table style="border: none; border-collapse: collapse; font-size: 11px;">
                <tr>
                    <td style="padding: 1px 8px 1px 0;">Satuan Pendidikan</td>
                    <td style="padding: 1px 6px;">:</td>
                    <td style="padding: 1px 0;">${profil.nama_sekolah || '-'}</td>
                </tr>
                <tr>
                    <td style="padding: 1px 8px 1px 0; vertical-align: top;">Nama ASN (Guru)</td>
                    <td style="padding: 1px 6px; vertical-align: top;">:</td>
                    <td style="padding: 1px 0;">
                        <div style="font-weight: bold;">${profil.nama_guru || '-'}</div>
                        <div>NIP. ${profil.nip_guru || '-'}</div>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 1px 8px 1px 0;">Periode</td>
                    <td style="padding: 1px 6px;">:</td>
                    <td style="padding: 1px 0;">${periodeText}</td>
                </tr>
            </table>
        </div>
        <div class="table-responsive">
            <table border="1" cellspacing="0" cellpadding="4" style="width: 100%; border-collapse: collapse; font-size: 10px;">
                <thead style="background-color: #f8cbad;">
                    <tr style="text-align: center; vertical-align: middle;">
                        <th>No</th>
                        <th>Hari,<br>Tanggal</th>
                        <th>Waktu<br>(WITA)</th>
                        <th>Tempat<br>Kegiatan</th>
                        <th>Uraian Kegiatan</th>
                        <th>Catatan/<br>Hasil Kegiatan</th>
                        <th>Refleksi</th>
                        <th>Tindak Lanjut</th>
                        ${sertakanFoto ? '<th>Dokumentasi<br>Kegiatan</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${rows || `<tr><td colspan="${sertakanFoto ? 9 : 8}" style="text-align:center; padding:12px;">Tidak ada data kegiatan ASN pada periode yang dipilih.</td></tr>`}
                </tbody>
            </table>
        </div>
        ${buatBlokTandaTangan(profil, 'Guru yang Membuat Laporan')}
    </div>`;
}

function cetakLaporan() {
    window.print();
}