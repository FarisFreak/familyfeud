<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';
import {
  useClipboard,
  useFileDialog,
  useNow,
  useConfirmDialog
} from '@vueuse/core';
import { useSortable, type UseSortableOptions } from '@vueuse/integrations/useSortable';
import type { GameType, Question } from '~/types';

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
interface EditableAnswer {
  id: string;
  text: string;
  points: number;
}

interface EditableQuestion {
  id: string;
  type: GameType;
  question: string;
  answers: EditableAnswer[];
  multiplier?: number;
}

// ─────────────────────────────────────────────
// VUEUSE COMPOSABLES
// ─────────────────────────────────────────────
const { copy: copyToClipboard, copied: isCopied } = useClipboard();
const { open: openFileImport, onChange: onFileImportChange } = useFileDialog({
  accept: '.json',
  multiple: false,
  reset: true
});
const now = useNow({ interval: 1000 });
const {
  isRevealed: isConfirmRevealed,
  reveal: showConfirm,
  confirm: confirmAction,
  cancel: cancelConfirm
} = useConfirmDialog();

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
const questions = ref<EditableQuestion[]>([]);
const currentQuestion = ref<EditableQuestion | null>(null);
const isEditing = ref(false);
const exportJson = ref('');
const errors = ref<Record<string, string>>({});

// Modal State
const showModal = ref(false);
const modalMode = ref<'create' | 'edit'>('create');
const formErrors = ref<Record<string, string>>({});

// PDF State
const showPdfPreview = ref(false);
const pdfMode = ref<'single' | 'all'>('single');
const pdfQuestion = ref<EditableQuestion | null>(null);
const isGeneratingPdf = ref(false);

// Drag & Drop
const questionListRef = ref<HTMLElement | null>(null);

// ─────────────────────────────────────────────
// COMPUTED
// ─────────────────────────────────────────────
const questionCount = computed(() => questions.value.length);
const topSurveyCount = computed(() => questions.value.filter(q => q.type === 'top_survey').length);
const mainGameCount = computed(() => questions.value.filter(q => q.type === 'main_game').length);
const formattedTimestamp = computed(() => new Date(now.value).toLocaleString('id-ID'));

// ─────────────────────────────────────────────
// HELPERS & VALIDATION
// ─────────────────────────────────────────────
const generateId = (prefix: string): string => {
  const ts = Date.now().toString(36).slice(-4);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${ts}${rand}`.toUpperCase();
};

// ✅ VALIDATION: Check for duplicate question IDs
const findDuplicateQuestionIds = (newQuestions: EditableQuestion[], existingIds: Set<string>): string[] => {
  const duplicates: string[] = [];
  newQuestions.forEach(q => {
    if (existingIds.has(q.id)) {
      duplicates.push(q.id);
    }
  });
  return duplicates;
};

// ✅ VALIDATION: Check for duplicate answer IDs within a question
const findDuplicateAnswerIds = (answers: EditableAnswer[]): string[] => {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  answers.forEach(a => {
    if (seen.has(a.id)) {
      duplicates.push(a.id);
    } else {
      seen.add(a.id);
    }
  });
  return duplicates;
};

// ✅ FIX: Auto-generate unique ID for questions
const generateUniqueQuestionId = (prefix: string, existingIds: Set<string>): string => {
  let id: string;
  do {
    id = generateId(prefix);
  } while (existingIds.has(id));
  return id;
};

// ✅ FIX: Auto-generate unique answer IDs within a question
const fixDuplicateAnswerIds = (answers: EditableAnswer[]): EditableAnswer[] => {
  const usedIds = new Set<string>();
  return answers.map((a, idx) => {
    if (usedIds.has(a.id) || a.id.trim() === '') {
      // Generate new unique ID
      let newId: string;
      do {
        newId = (idx + 1).toString();
      } while (usedIds.has(newId));
      return { ...a, id: newId };
    }
    usedIds.add(a.id);
    return { ...a };
  });
};

const createNewQuestion = (type: Exclude<GameType, null>): EditableQuestion => ({
  id: generateId(type === 'top_survey' ? 'TS' : 'R'),
  type,
  question: '',
  multiplier: 1,
  answers: Array.from({ length: 6 }, (_, i) => ({ id: (i + 1).toString(), text: '', points: 0 }))
});

const toExportFormat = (q: EditableQuestion): Question => {
  const base: Question = {
    id: q.id,
    type: q.type,
    question: q.question,
    answers: q.answers.map(a => ({ id: a.id, text: a.text, points: a.points }))
  };
  if (q.multiplier !== undefined && q.multiplier !== 1) base.multiplier = q.multiplier;
  return base;
};

const getEffectivePoints = (answer: EditableAnswer, multiplier?: number) => answer.points * (multiplier ?? 1);
const getTotalPoints = (question: EditableQuestion) => question.answers.reduce((sum, a) => sum + getEffectivePoints(a, question.multiplier), 0);

// ─────────────────────────────────────────────
// DRAG & DROP INIT (FIXED PROPERLY)
// ─────────────────────────────────────────────
useSortable(questionListRef, questions, {
  animation: 150,
  handle: '.drag-handle',

  onUpdate: (e: { oldIndex: number; newIndex: number }) => {
    const { oldIndex, newIndex } = e;
    if (oldIndex === newIndex) return;
    const updated = [...questions.value];
    const movedItem = updated.splice(oldIndex, 1)[0]!;
    updated.splice(newIndex, 0, movedItem);
    questions.value = updated;
  },

  onEnd: () => {
    generateExport();
  }
} as UseSortableOptions);

// ─────────────────────────────────────────────
// MODAL FORM ACTIONS
// ─────────────────────────────────────────────
const openCreateModal = (type: Exclude<GameType, null>) => {
  currentQuestion.value = createNewQuestion(type);
  modalMode.value = 'create';
  formErrors.value = {};
  showModal.value = true;
};

const openEditModal = (question: EditableQuestion) => {
  currentQuestion.value = { ...question, answers: question.answers.map(a => ({ ...a })) };
  modalMode.value = 'edit';
  formErrors.value = {};
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  currentQuestion.value = null;
  formErrors.value = {};
};

const validateForm = (): boolean => {
  formErrors.value = {};
  const q = currentQuestion.value;
  if (!q) return false;

  if (!q.question.trim()) formErrors.value.question = 'Pertanyaan wajib diisi';

  // ✅ VALIDATION: Check answer IDs for duplicates
  const duplicateAnswerIds = findDuplicateAnswerIds(q.answers);
  if (duplicateAnswerIds.length > 0) {
    formErrors.value.answers = `ID jawaban duplikat: ${duplicateAnswerIds.join(', ')}`;
    return false;
  }

  q.answers.forEach((answer, idx) => {
    if (!answer.text.trim()) formErrors.value[`answer_${idx}_text`] = 'Jawaban wajib diisi';
    if (answer.points < 0) formErrors.value[`answer_${idx}_points`] = 'Poin tidak boleh negatif';
  });

  if (q.type === 'top_survey') {
    const points = q.answers.map(a => a.points).filter(p => p > 0);
    if (new Set(points).size !== points.length) {
      formErrors.value.answers = 'Poin jawaban harus unik untuk Top Survey';
    }
  }

  if (q.multiplier !== undefined && q.multiplier < 1) {
    formErrors.value.multiplier = 'Multiplier minimal 1';
  }

  return Object.keys(formErrors.value).length === 0;
};

const saveFromModal = () => {
  if (!validateForm() || !currentQuestion.value) return;

  const q = currentQuestion.value;

  // ✅ VALIDATION: Check if question ID already exists (for new questions)
  if (modalMode.value === 'create') {
    const existingIds = new Set(questions.value.map(q => q.id));
    if (existingIds.has(q.id)) {
      // Auto-generate new unique ID
      q.id = generateUniqueQuestionId(q.type === 'top_survey' ? 'TS' : 'R', existingIds);
      alert(`⚠️ ID "${q.id}" sudah ada. ID baru dibuat: ${q.id}`);
    }
  }

  q.answers.sort((a, b) => b.points - a.points);
  q.answers.forEach((answer, idx) => { answer.id = (idx + 1).toString(); });

  const exportReady = toExportFormat(q);

  if (modalMode.value === 'edit') {
    const index = questions.value.findIndex(q => q.id === exportReady.id);
    if (index !== -1) {
      questions.value[index] = { ...exportReady, multiplier: exportReady.multiplier ?? 1, answers: exportReady.answers.map(a => ({ ...a })) };
    }
  } else {
    questions.value.push({ ...exportReady, multiplier: exportReady.multiplier ?? 1, answers: exportReady.answers.map(a => ({ ...a })) });
  }

  generateExport();
  closeModal();
};

// ─────────────────────────────────────────────
// CRUD ACTIONS (List Level)
// ─────────────────────────────────────────────
const deleteQuestion = async (id: string) => {
  const { isCanceled } = await showConfirm();
  if (isCanceled) return;
  questions.value = questions.value.filter(q => q.id !== id);
  generateExport();
};

const addAnswer = () => {
  if (!currentQuestion.value) return;
  // Generate unique answer ID
  const nextId = (currentQuestion.value.answers.length + 1).toString();
  currentQuestion.value.answers.push({
    id: nextId,
    text: '',
    points: 0
  });
};

const removeAnswer = (index: number) => {
  if (!currentQuestion.value) return;
  if (currentQuestion.value.answers.length > 1) {
    currentQuestion.value.answers.splice(index, 1);
    // Re-index answer IDs to be sequential
    currentQuestion.value.answers.forEach((a, idx) => { a.id = (idx + 1).toString(); });
  }
};

const sortAnswersByPoints = () => {
  if (!currentQuestion.value) return;
  currentQuestion.value.answers.sort((a, b) => b.points - a.points);
  // Re-index answer IDs after sort
  currentQuestion.value.answers.forEach((a, idx) => { a.id = (idx + 1).toString(); });
};

// ─────────────────────────────────────────────
// IMPORT / EXPORT WITH ID VALIDATION
// ─────────────────────────────────────────────
const generateExport = () => {
  exportJson.value = JSON.stringify(questions.value.map(toExportFormat), null, 2);
};

const handleCopyJson = async () => {
  await copyToClipboard(exportJson.value);
  if (isCopied.value) alert('✅ JSON berhasil disalin!');
  else alert('❌ Gagal menyalin. Copy manual.');
};

const downloadJson = () => {
  const blob = new Blob([exportJson.value], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `family-100-questions-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// ✅ FIX: Import dengan Validasi ID Komprehensif
const handleImportConfirm = async (converted: EditableQuestion[]) => {
  // 1. Validasi ID answer dalam setiap question
  const questionsWithDuplicateAnswers = converted.filter(q => {
    const dups = findDuplicateAnswerIds(q.answers);
    return dups.length > 0;
  });

  if (questionsWithDuplicateAnswers.length > 0) {
    const msg = `❌ Ada ${questionsWithDuplicateAnswers.length} pertanyaan dengan ID jawaban duplikat.\n\nPertanyaan:\n${questionsWithDuplicateAnswers.map(q => `• ${q.id}: [${findDuplicateAnswerIds(q.answers).join(', ')}]`).join('\n')}\n\nSilakan perbaiki file JSON terlebih dahulu.`;
    alert(msg);
    return;
  }

  // 2. Cek konflik ID question dengan data yang sudah ada
  const existingIds = new Set(questions.value.map(q => q.id));
  const duplicateIds = findDuplicateQuestionIds(converted, existingIds);

  if (duplicateIds.length > 0) {
    const { isCanceled } = await showConfirm();
    if (isCanceled) return;

    // Tawarkan opsi: Auto-fix atau batal
    const autoFix = window.confirm(
      `⚠️ Ditemukan ${duplicateIds.length} ID pertanyaan yang sudah ada:\n${duplicateIds.join(', ')}\n\nPilih:\n• OK: Auto-generate ID baru untuk yang duplikat\n• Cancel: Batalkan import`
    );

    if (!autoFix) return;

    // Auto-fix: generate ID baru untuk yang duplikat
    converted = converted.map(q => {
      if (duplicateIds.includes(q.id)) {
        const newId = generateUniqueQuestionId(q.type === 'top_survey' ? 'TS' : 'R', existingIds);
        console.log(`🔄 ID "${q.id}" diganti menjadi "${newId}"`);
        existingIds.add(newId);
        return { ...q, id: newId };
      }
      existingIds.add(q.id);
      return q;
    });

    alert(`✅ ${duplicateIds.length} ID duplikat telah di-auto-fix. Import dilanjutkan.`);
  }

  // 3. Tanyakan mode: Tambahkan atau Ganti semua
  const { isCanceled: modeCanceled } = await showConfirm();
  if (modeCanceled) return;

  const mode = window.confirm(`Import ${converted.length} pertanyaan?\nOK: Tambahkan\nCancel: Ganti semua`);
  if (mode) {
    questions.value.push(...converted);
  } else {
    questions.value = converted;
  }
  generateExport();
  alert('✅ Import berhasil!');
};

onFileImportChange(async (files) => {
  const file = files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const imported: Question[] = JSON.parse(e.target?.result as string);
      if (!Array.isArray(imported)) throw new Error('Format JSON harus array');

      const converted = imported.map((q, idx) => ({
        ...q,
        multiplier: q.multiplier ?? 1,
        answers: q.answers.map((a, aIdx) => ({
          ...a,
          // Jika ID answer kosong atau invalid, generate default
          id: a.id?.trim() ? a.id : (aIdx + 1).toString()
        }))
      }));

      await handleImportConfirm(converted);
    } catch (err: any) {
      alert(`❌ Import gagal: ${err.message}`);
    }
  };
  reader.readAsText(file);
});

const loadSampleData = () => {
  const hasData = questions.value.length > 0;
  const message = `Load data contoh Family 100?${hasData ? '\n\n⚠️ Data yang sudah ada akan DIHAPUS.' : ''}`;
  if (!confirm(message)) return;

  const sampleData: EditableQuestion[] = [
    {
      id: 'TS1', type: 'top_survey', question: 'Sebutkan alasan paling umum orang telat kerja!', multiplier: 1,
      answers: [
        { id: '1', text: 'MACET', points: 42 }, { id: '2', text: 'BANGUN KESIANGAN', points: 28 },
        { id: '3', text: 'ANAK SAKIT', points: 18 }, { id: '4', text: 'KENDARAAN RUSAK', points: 12 }
      ]
    },
    {
      id: 'R1_Q1', type: 'main_game', question: 'Sebutkan tempat berlibur favorit keluarga Indonesia!', multiplier: 2,
      answers: [
        { id: '1', text: 'BALI', points: 45 }, { id: '2', text: 'BANDUNG', points: 32 },
        { id: '3', text: 'YOGYAKARTA', points: 18 }, { id: '4', text: 'JAKARTA', points: 12 },
        { id: '5', text: 'MALANG', points: 8 }, { id: '6', text: 'LOMBOK', points: 5 }
      ]
    }
  ];

  // ✅ VALIDATION: Check for ID conflicts with sample data
  const existingIds = new Set(questions.value.map(q => q.id));
  const sampleIds = sampleData.map(q => q.id);
  const conflicts = sampleIds.filter(id => existingIds.has(id));

  if (conflicts.length > 0) {
    if (!confirm(`⚠️ Ada ${conflicts.length} ID sample yang bentrok dengan data Anda:\n${conflicts.join(', ')}\n\nLanjutkan? (ID sample akan di-auto-fix)`)) {
      return;
    }
    // Auto-fix sample IDs
    sampleData.forEach(q => {
      if (conflicts.includes(q.id)) {
        q.id = generateUniqueQuestionId(q.type === 'top_survey' ? 'TS' : 'R', existingIds);
      }
    });
  }

  questions.value = sampleData;
  generateExport();
  alert('✅ Data contoh berhasil dimuat!');
};

const clearAll = async () => {
  const { isCanceled } = await showConfirm();
  if (isCanceled) return;
  questions.value = [];
  generateExport();
};

// ─────────────────────────────────────────────
// PDF GENERATION
// ─────────────────────────────────────────────
const openSinglePdfPreview = (question: EditableQuestion) => {
  pdfMode.value = 'single';
  pdfQuestion.value = question;
  showPdfPreview.value = true;
};

const openAllPdfPreview = () => {
  if (questions.value.length === 0) { alert('⚠️ Tidak ada pertanyaan untuk PDF.'); return; }
  pdfMode.value = 'all';
  pdfQuestion.value = null;
  showPdfPreview.value = true;
};

const closePdfPreview = () => { showPdfPreview.value = false; pdfQuestion.value = null; };

const generatePdf = async () => {
  isGeneratingPdf.value = true;
  try {
    const elementId = pdfMode.value === 'single' ? 'pdf-content-single' : 'pdf-content-all';
    const element = document.getElementById(elementId);
    if (!element) throw new Error('Elemen PDF tidak ditemukan');

    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2;

    const ratio = Math.min(availW / canvas.width, availH / canvas.height);
    const finalW = canvas.width * ratio;
    const finalH = canvas.height * ratio;

    if (pdfMode.value === 'single') {
      pdf.addImage(imgData, 'PNG', margin, margin, finalW, finalH);
    } else {
      let hLeft = finalH, pos = margin;
      pdf.addImage(imgData, 'PNG', margin, pos, finalW, finalH);
      hLeft -= availH;
      while (hLeft > 0) {
        pos = hLeft - finalH + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, pos, finalW, finalH);
        hLeft -= availH;
      }
    }

    const filename = pdfMode.value === 'single'
      ? `family100-host-sheet-${pdfQuestion.value?.id}.pdf`
      : `family100-host-sheets-all-${new Date().toISOString().slice(0, 10)}.pdf`;

    pdf.save(filename);
    // ✅ REMOVED: alert('✅ PDF berhasil diunduh!');
  } catch (error: any) {
    console.error('PDF error:', error);
    alert(`❌ Gagal membuat PDF: ${error.message}`);
  } finally {
    isGeneratingPdf.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-900 text-white p-6">
    <UContainer>
      <!-- Header -->
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-gray-700">
        <div>
          <h1 class="text-3xl font-bold text-yellow-400">🎮 Family 100 Question Manager</h1>
          <p class="text-gray-400">Buat & kelola data pertanyaan Family 100</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton color="primary" variant="soft" @click="openFileImport()" icon="i-lucide-upload">Import JSON</UButton>
          <UButton color="warning" variant="soft" @click="openAllPdfPreview" icon="i-lucide-file-text" :disabled="questions.length === 0">📄 PDF All</UButton>
          <UButton color="secondary" variant="soft" @click="loadSampleData" icon="i-lucide-file-json">Sample</UButton>
          <UButton color="error" variant="soft" @click="clearAll" icon="i-lucide-trash">Clear</UButton>
        </div>
      </div>

      <!-- Stats (FIXED: 3 columns) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div class="bg-gray-800 p-4 rounded-lg text-center">
          <p class="text-3xl font-bold text-yellow-400">{{ questionCount }}</p>
          <p class="text-sm text-gray-400">Total Questions</p>
        </div>
        <div class="bg-gray-800 p-4 rounded-lg text-center">
          <p class="text-3xl font-bold text-info">{{ topSurveyCount }}</p>
          <p class="text-sm text-gray-400">Top Survey</p>
        </div>
        <div class="bg-gray-800 p-4 rounded-lg text-center">
          <p class="text-3xl font-bold text-success">{{ mainGameCount }}</p>
          <p class="text-sm text-gray-400">Main Game</p>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex gap-4 mb-6">
        <UButton color="info" @click="openCreateModal('top_survey')" icon="i-lucide-plus" class="flex-1">+ Top Survey</UButton>
        <UButton color="success" @click="openCreateModal('main_game')" icon="i-lucide-plus" class="flex-1">+ Main Game</UButton>
      </div>

      <!-- Question List (Draggable) -->
      <div class="space-y-3">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-xl font-bold">Daftar Pertanyaan <span class="text-sm font-normal text-gray-400">(drag untuk urutkan)</span></h2>
          <span class="text-sm text-gray-400">{{ questions.length }} items</span>
        </div>
        <div v-if="questions.length === 0" class="text-center py-12 text-gray-500">
          <Icon name="i-lucide-list" class="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Belum ada pertanyaan. Klik tombol di atas untuk mulai!</p>
        </div>
        <div ref="questionListRef" class="space-y-3">
          <div v-for="q in questions" :key="q.id" :data-id="q.id"
            class="bg-gray-800 p-4 rounded-lg flex items-center gap-3 group hover:border-yellow-400/50 border border-transparent transition-all cursor-grab active:cursor-grabbing">

            <!-- Drag Handle -->
            <button class="drag-handle p-2 text-gray-500 hover:text-yellow-400 transition-colors" title="Drag untuk urutkan">
              <Icon name="i-lucide-grip-vertical" class="w-5 h-5" />
            </button>

            <!-- Content -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <UBadge :color="q.type === 'top_survey' ? 'info' : 'success'" size="xs">{{ q.type?.toUpperCase() || 'UNSET' }}</UBadge>
                <span class="text-xs text-gray-500 font-mono">{{ q.id }}</span>
                <UBadge v-if="q.multiplier && q.multiplier !== 1" color="warning" size="xs" variant="solid">×{{ q.multiplier }}</UBadge>
              </div>
              <p class="font-medium truncate">{{ q.question || '<em>Untitled</em>' }}</p>
              <p class="text-xs text-gray-500 mt-1">{{ q.answers.length }} answers • Top: {{ q.answers[0]?.text || '-' }} ({{ q.answers[0]?.points || 0 }} pts)</p>
            </div>

            <!-- Actions -->
            <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <UButton color="secondary" variant="ghost" size="xs" icon="i-lucide-file-text" @click="openSinglePdfPreview(q)" title="PDF" />
              <UButton color="secondary" variant="ghost" size="xs" icon="i-lucide-edit" @click="openEditModal(q)" />
              <UButton color="error" variant="ghost" size="xs" icon="i-lucide-trash" @click="() => deleteQuestion(q.id)" />
            </div>
          </div>
        </div>
      </div>

      <!-- Export Section -->
      <div v-if="questions.length > 0" class="mt-8">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-xl font-bold">📦 Export JSON</h2>
          <div class="flex gap-2">
            <UButton color="secondary" variant="soft" icon="i-lucide-copy" @click="handleCopyJson" :disabled="!exportJson">
              {{ isCopied ? '✅ Copied!' : 'Copy' }}
            </UButton>
            <UButton color="primary" icon="i-lucide-download" @click="downloadJson">Download</UButton>
          </div>
        </div>
        <div class="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-auto max-h-96 border border-gray-700"><pre>{{ exportJson }}</pre></div>
      </div>
    </UContainer>
  </div>

  <!-- ✅ MODAL FORM FOR CREATE/EDIT -->
  <div v-if="showModal && currentQuestion" class="fixed inset-0 z-[150] bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
    <div class="bg-gray-800 text-white rounded-xl w-full max-w-2xl max-h-[95vh] overflow-hidden flex flex-col shadow-2xl border border-gray-700">

      <!-- Modal Header -->
      <div class="flex items-center justify-between p-4 border-b border-gray-700 bg-gray-900/50">
        <h3 class="font-bold text-lg">
          {{ modalMode === 'create' ? '➕ New' : '✏️ Edit' }}
          {{ currentQuestion.type === 'top_survey' ? 'Top Survey' : 'Main Game' }}
        </h3>
        <UButton color="secondary" variant="ghost" size="sm" icon="i-lucide-x" @click="closeModal" />
      </div>

      <!-- Modal Body (Scrollable) -->
      <div class="flex-1 overflow-y-auto p-6 space-y-5">

        <!-- Question Text -->
        <div>
          <label class="block text-sm font-medium mb-2">Pertanyaan <span class="text-red-400">*</span></label>
          <UTextarea
            v-model="currentQuestion.question"
            placeholder="Contoh: Sebutkan alasan paling umum orang telat kerja!"
            class="w-full"
            :class="{ 'border-red-500': formErrors.question }"
            :rows="3"
          />
          <p v-if="formErrors.question" class="text-red-400 text-xs mt-1">{{ formErrors.question }}</p>
        </div>

        <!-- Multiplier -->
        <div>
          <label class="block text-sm font-medium mb-2">Multiplier Poin <span class="text-gray-500 text-xs">(Default: 1)</span></label>
          <div class="flex items-center gap-4">
            <UInputNumber v-model="currentQuestion.multiplier" :min="1" :max="10" class="w-24" placeholder="1" />
            <span class="text-gray-400 text-sm">
              × poin <span v-if="currentQuestion.multiplier === 1" class="text-gray-600">(default)</span>
              <span v-else class="text-yellow-400 font-bold">→ {{ currentQuestion.multiplier }}x</span>
            </span>
          </div>
          <p v-if="formErrors.multiplier" class="text-red-400 text-xs mt-1">{{ formErrors.multiplier }}</p>
        </div>

        <!-- Answers Section -->
        <div>
          <div class="flex items-center justify-between mb-3">
            <label class="block text-sm font-medium">Jawaban <span class="text-red-400">*</span></label>
            <div class="flex gap-2">
              <UButton size="xs" color="secondary" variant="soft" icon="i-lucide-sort-desc" @click="sortAnswersByPoints">Sort by Points</UButton>
              <UButton size="xs" color="secondary" variant="soft" icon="i-lucide-plus" @click="addAnswer">+ Add Answer</UButton>
            </div>
          </div>

          <p v-if="formErrors.answers" class="text-red-400 text-xs mb-2">{{ formErrors.answers }}</p>

          <div class="space-y-3 max-h-64 overflow-y-auto pr-2">
            <div v-for="(answer, idx) in currentQuestion.answers" :key="answer.id"
              class="flex items-start gap-3 p-3 bg-gray-700/50 rounded-lg border border-gray-600">

              <!-- Rank Badge -->
              <div class="flex flex-col items-center shrink-0">
                <div class="w-7 h-7 rounded-full bg-yellow-400/20 border border-yellow-400/50 flex items-center justify-center text-yellow-400 font-bold text-xs">{{ idx + 1 }}</div>
              </div>

              <!-- Answer Inputs -->
              <div class="flex-1 grid grid-cols-[2fr_1fr_auto] gap-3">
                <div>
                  <UInput
                    v-model="answer.text"
                    placeholder="Jawaban..."
                    class="w-full"
                    size="sm"
                    :class="{ 'border-red-500': formErrors[`answer_${idx}_text`] }"
                  />
                  <p v-if="formErrors[`answer_${idx}_text`]" class="text-red-400 text-[10px] mt-0.5">{{ formErrors[`answer_${idx}_text`] }}</p>
                </div>
                <div>
                  <UInputNumber
                    v-model="answer.points"
                    :min="0"
                    placeholder="Poin"
                    size="sm"
                    :class="{ 'border-red-500': formErrors[`answer_${idx}_points`] }"
                  />
                  <p v-if="formErrors[`answer_${idx}_points`]" class="text-red-400 text-[10px] mt-0.5">{{ formErrors[`answer_${idx}_points`] }}</p>
                </div>
                <UButton
                  v-if="currentQuestion.answers.length > 1"
                  color="error"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-trash"
                  @click="removeAnswer(idx)"
                  class="self-center mt-5"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="flex gap-3 p-4 border-t border-gray-700 bg-gray-900/50">
        <UButton color="secondary" variant="soft" @click="closeModal" class="flex-1">Cancel</UButton>
        <UButton color="primary" @click="saveFromModal" class="flex-1">💾 Save Question</UButton>
      </div>
    </div>
  </div>

  <!-- Confirm Dialog Modal -->
  <div v-if="isConfirmRevealed" class="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4">
    <div class="bg-white rounded-lg p-6 max-w-sm w-full text-gray-900">
      <h3 class="font-bold text-lg mb-4">Konfirmasi</h3>
      <p class="text-gray-600 mb-6">Apakah Anda yakin ingin melanjutkan?</p>
      <div class="flex gap-3 justify-end">
        <UButton color="secondary" @click="cancelConfirm">Batal</UButton>
        <UButton color="error" @click="confirmAction">Ya, Lanjutkan</UButton>
      </div>
    </div>
  </div>

  <!-- PDF Preview Modal -->
  <div v-if="showPdfPreview" class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-2 overflow-y-auto">
    <div class="bg-white text-black rounded-lg w-full max-w-3xl max-h-[95vh] overflow-hidden flex flex-col">
      <!-- Modal Header -->
      <div class="flex items-center justify-between p-3 border-b bg-gray-100 shrink-0">
        <h3 class="font-bold text-sm">📄 Host Sheet PDF <span v-if="pdfMode === 'all'" class="text-gray-500 font-normal">({{ questions.length }} questions)</span><span v-else-if="pdfQuestion" class="text-gray-500 font-normal">({{ pdfQuestion.id }})</span></h3>
        <div class="flex gap-2">
          <UButton color="secondary" size="xs" @click="closePdfPreview">Close</UButton>
          <UButton color="primary" size="xs" icon="i-lucide-download" @click="generatePdf" :loading="isGeneratingPdf" :disabled="isGeneratingPdf">{{ isGeneratingPdf ? 'Generating...' : '📥 Download PDF' }}</UButton>
        </div>
      </div>
      <!-- Preview Content -->
      <div class="flex-1 overflow-auto p-4 bg-gray-50">
        <!-- Single Question -->
        <div v-if="pdfMode === 'single' && pdfQuestion" id="pdf-content-single" class="pdf-content bg-white p-6 rounded shadow max-w-md mx-auto">
          <div class="host-header flex items-center justify-between pb-3 mb-4 border-b-2 border-black">
            <div class="flex items-center gap-2"><span class="font-mono text-xs font-bold bg-gray-200 px-2 py-0.5 rounded">{{ pdfQuestion.id }}</span><span class="text-xs font-bold uppercase">{{ pdfQuestion.type }}</span></div>
            <span v-if="pdfQuestion.multiplier && pdfQuestion.multiplier !== 1" class="text-xs font-black bg-yellow-300 text-black px-2 py-0.5 rounded border border-black">×{{ pdfQuestion.multiplier }}</span>
          </div>
          <p class="host-question text-base font-bold leading-tight mb-4 uppercase text-center">{{ pdfQuestion.question }}</p>
          <div class="host-answers space-y-2 mb-4">
            <div v-for="(answer, idx) in pdfQuestion.answers" :key="answer.id" class="host-answer flex items-center justify-between py-2 px-3 bg-gray-50 rounded">
              <div class="flex items-center gap-3 flex-1"><span class="w-6 h-6 flex items-center justify-center bg-black text-white text-sm font-bold rounded-full shrink-0">{{ idx + 1 }}</span><span class="text-sm font-medium uppercase">{{ answer.text }}</span></div>
              <span class="text-sm font-mono font-bold ml-2 shrink-0">{{ getEffectivePoints(answer, pdfQuestion.multiplier) }}</span>
            </div>
          </div>
          <div class="host-footer mt-4 pt-3 border-t border-gray-400 flex justify-between items-center"><span class="text-xs font-bold uppercase">Total:</span><span class="text-xl font-black font-mono">{{ getTotalPoints(pdfQuestion) }}</span></div>
          <p v-if="pdfQuestion.multiplier && pdfQuestion.multiplier !== 1" class="text-xs text-gray-500 italic mt-2 text-center">* Poin sudah dikali {{ pdfQuestion.multiplier }}x</p>
        </div>
        <!-- All Questions -->
        <div v-else-if="pdfMode === 'all'" id="pdf-content-all" class="pdf-content bg-white p-6 rounded shadow">
          <div class="all-header text-center mb-4 pb-4 border-b-4 border-black">
            <h1 class="text-3xl font-black uppercase tracking-wider mb-2">Family 100</h1>
            <p class="text-xl font-bold">HOST REFERENCE SHEET</p>
            <p class="text-sm text-gray-600 mt-3">Generated: {{ formattedTimestamp }} • {{ questions.length }} Questions</p>
          </div>
          <div class="all-questions space-y-6">
            <div v-for="q in questions" :key="q.id" class="all-question-card pb-2 mb-4 border-b border-gray-300 last:border-b-0">
              <div class="q-header flex items-center justify-between pb-2 mb-3 border-b border-gray-400">
                <div class="flex items-center gap-2"><span class="font-mono text-xs font-bold bg-gray-200 px-2 py-0.5 rounded">{{ q.id }}</span><span class="text-xs font-bold uppercase">{{ q.type }}</span></div>
                <span v-if="q.multiplier && q.multiplier !== 1" class="text-xs font-black bg-yellow-300 text-black px-2 py-0.5 rounded border border-black">×{{ q.multiplier }}</span>
              </div>
              <p class="q-text text-sm font-bold leading-tight mb-3 uppercase">{{ q.question }}</p>
              <div class="q-answers grid grid-cols-2 gap-x-6 gap-y-1">
                <div v-for="(answer, idx) in q.answers" :key="answer.id" class="q-answer flex items-center justify-between py-1">
                  <div class="flex items-center gap-2"><span class="w-5 h-5 flex items-center justify-center bg-black text-white text-xs font-bold rounded-full shrink-0">{{ idx + 1 }}</span><span class="text-xs font-medium uppercase">{{ answer.text }}</span></div>
                  <span class="text-xs font-mono font-bold ml-2 shrink-0">{{ getEffectivePoints(answer, q.multiplier) }}</span>
                </div>
              </div>
              <div class="q-footer mt-3 pt-2 border-t border-gray-300 flex justify-end"><span class="text-xs font-bold">Total: {{ getTotalPoints(q) }}</span></div>
            </div>
          </div>
          <div class="all-footer mt-4 pt-4 border-t-2 border-black text-center">
            <p class="text-xs text-gray-600">🎤 Host Tips: • Poin sudah termasuk multiplier • Strike jika tidak ada di daftar</p>
            <p class="text-xs text-gray-400 mt-2">Family 100 Host Reference • Confidential</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Drag & Drop Styles */
.cursor-grab { cursor: grab; }
.active:cursor-grabbing { cursor: grabbing; }
.opacity-50 { opacity: 0.5; }
.scale-105 { transform: scale(1.05); }
.shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3); }

/* PDF Content - Safe colors for html2canvas-pro */
.pdf-content {
  --c-black: #000; --c-white: #fff; --c-gray-50: #f9fafb; --c-gray-300: #d1d5db; --c-gray-400: #9ca3af; --c-gray-500: #6b7280; --c-yellow-300: #fde047;
  color: var(--c-black) !important; background: var(--c-white) !important; font-family: system-ui, sans-serif !important; line-height: 1.4 !important;
  box-shadow: none !important; animation: none !important; transition: none !important;
}
.pdf-content * { color: var(--c-black) !important; }
.pdf-content .text-gray-500, .pdf-content .text-gray-400 { color: var(--c-gray-500) !important; }
.pdf-content .bg-gray-50 { background: var(--c-gray-50) !important; }
.pdf-content span[class*="yellow"] { background: var(--c-yellow-300) !important; color: var(--c-black) !important; border: 1px solid var(--c-black) !important; }
.pdf-content .bg-black { background: var(--c-black) !important; color: var(--c-white) !important; }
.pdf-content .border-black, .pdf-content .host-header, .pdf-content .all-header { border-color: var(--c-black) !important; }
.pdf-content .border-gray-300, .pdf-content .border-gray-400, .pdf-content .host-footer, .pdf-content .q-footer { border-color: var(--c-gray-400) !important; }
.pdf-content .host-header { border-bottom: 2px solid var(--c-black) !important; }
.pdf-content .all-header { border-bottom: 4px solid var(--c-black) !important; }
.pdf-content .host-footer { border-top: 1px solid var(--c-gray-400) !important; }
.pdf-content .q-footer { border-top: 1px dashed var(--c-gray-400) !important; }
.pdf-content .all-footer { border-top: 2px solid var(--c-black) !important; }
.pdf-content .all-question-card { border-bottom: 1px solid var(--c-gray-300) !important; }
.pdf-content .all-question-card:last-child { border-bottom: none !important; }
.pdf-content .q-header { border-bottom: 1px solid var(--c-gray-400) !important; }
.pdf-content .host-answer { border-bottom: 1px dashed var(--c-gray-300) !important; }
.pdf-content .host-answer:last-child { border-bottom: none !important; }
</style>
