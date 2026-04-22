import type { Question } from "~/types";

export const QUESTIONS: Question[] = [
  {
    id: 'TS1',
    question: 'Sebutkan alasan paling umum orang telat kerja!',
    answers: [
      {
        text: 'MACET', points: 42,
        id: "1"
      },
      {
        text: 'BANGUN KESIANGAN', points: 28,
        id: "2"
      },
      {
        text: 'ANAK SAKIT', points: 18,
        id: "3"
      },
      {
        text: 'KENDARAAN RUSAK', points: 12,
        id: "4"
      },
    ],
    type: 'top_survey'
  },
  {
    id: 'TS2',
    type: 'top_survey',
    question: 'Sebutkan pekerjaan rumah yang paling tidak disukai!',
    answers: [
      {
        text: 'NYUCI PIRING', points: 35,
        id: "1"
      },
      {
        text: 'NYAPU/NGEPEL', points: 30,
        id: "2"
      },
      {
        text: 'SETRIKA', points: 25,
        id: "3"
      },
      {
        text: 'BERESIN KAMAR MANDI', points: 18,
        id: "4"
      },
    ],
  },
  {
    id: 'R1_Q1',
    type: 'main_game',
    question: 'Sebutkan tempat berlibur favorit keluarga Indonesia!',
    multiplier: 1,
    answers: [
      {
        text: 'BALI', points: 45,
        id: "1"
      },
      {
        text: 'BANDUNG', points: 32,
        id: "2"
      },
      {
        text: 'YOGYAKARTA', points: 18,
        id: "3"
      },
      {
        text: 'JAKARTA', points: 12,
        id: "4"
      },
      {
        text: 'MALANG', points: 8,
        id: "5"
      },
      {
        text: 'LOMBOK', points: 5,
        id: "6"
      },
    ],
  },
  {
    id: 'R2_Q1',
    type: 'main_game',
    question: 'Sebutkan makanan favorit untuk sarapan!',
    multiplier: 2,
    answers: [
      {
        text: 'NASI GORENG', points: 40,
        id: "1"
      },
      {
        text: 'ROTI BAKAR', points: 28,
        id: "2"
      },
      {
        text: 'BUBUR AYAM', points: 20,
        id: "3"
      },
      {
        text: 'MIE GORENG', points: 15,
        id: "4"
      },
      {
        text: 'NASI UDUK', points: 10,
        id: "5"
      },
      {
        text: 'LONTONG SAYUR', points: 7,
        id: "6"
      },
    ],
  },
]
