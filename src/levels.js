(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  const LEVELS = [
    {
      id: 1,
      number: 1,
      title: "The Apprentice's Workshop",
      difficulty: 'Easy',
      subtitle: 'Tutorial • Learn Filament Matching & Core Safety',
      description:
        'Align three luminous filaments to their matching kiln rune sockets, guard the fragile core from overheating, and pull the control lever to seal your first kiln.',
      colors: ['crimson', 'azure', 'emerald'],
      inkDuration: 140,
      waterInterval: 30,
      waterLevels: [720, 668],
      hasSluice: false,
      hasFinalSeal: false,
      coreDamageRate: 5.5,
      conduits: [],
      tutorialSteps: [
        'Step 1: Click or drag a glowing Filament from the left loom onto its matching Rune Socket.',
        'Step 2: Watch the Thermometer & Fragile Core! Mismatches spike heat and crack the core.',
        'Step 3: All sockets matched! Click or press Space on the Kiln Control Lever below to seal it.'
      ],
      kilns: [
        {
          id: 'k1',
          name: 'I. HEARTH OF DAWN',
          x: 430,
          y: 160,
          w: 480,
          h: 250,
          startTemp: 24,
          heatRate: 0.75,
          sequenced: false,
          lever: { x: 670, y: 472, label: 'SEAL LEVER I' },
          targets: [
            { color: 'crimson', rx: 225, ry: 120 },
            { color: 'azure', rx: 325, ry: 120 },
            { color: 'emerald', rx: 425, ry: 120 }
          ]
        }
      ]
    },
    {
      id: 2,
      number: 2,
      title: 'The Flooded Archive',
      difficulty: 'Medium',
      subtitle: 'Two Kilns • Rising Tide Every 10s',
      description:
        'Tidewater creeps into the lower archive every 10 seconds. Stabilize the Lower Archive kiln before its lever submerges, or pull the upper Sluice Drain valve to pump the flood.',
      colors: ['crimson', 'azure', 'emerald', 'amber'],
      inkDuration: 105,
      waterInterval: 10,
      waterLevels: [720, 645, 565, 505, 445],
      hasSluice: true,
      sluicePos: { x: 1180, y: 185 },
      sluiceCooldown: 6,
      hasFinalSeal: false,
      coreDamageRate: 7.5,
      conduits: [['k1', 'k2']],
      kilns: [
        {
          id: 'k1',
          name: 'I. LOWER ARCHIVE',
          x: 245,
          y: 315,
          w: 425,
          h: 210,
          startTemp: 30,
          heatRate: 1.65,
          sequenced: false,
          lever: { x: 458, y: 580, label: 'LOWER LEVER' },
          targets: [
            { color: 'crimson', rx: 200, ry: 112 },
            { color: 'azure', rx: 285, ry: 112 },
            { color: 'amber', rx: 370, ry: 112 }
          ]
        },
        {
          id: 'k2',
          name: 'II. UPPER SCRIPTORIUM',
          x: 705,
          y: 90,
          w: 425,
          h: 210,
          startTemp: 26,
          heatRate: 1.35,
          sequenced: false,
          lever: { x: 918, y: 355, label: 'UPPER LEVER' },
          targets: [
            { color: 'emerald', rx: 200, ry: 112 },
            { color: 'amber', rx: 285, ry: 112 },
            { color: 'crimson', rx: 370, ry: 112 }
          ]
        }
      ]
    },
    {
      id: 3,
      number: 3,
      title: 'The Three-Seal Chamber',
      difficulty: 'Hard',
      subtitle: 'Three Interconnected Kilns • Sequenced Runes • Tide 8s',
      description:
        'Three coupled kilns share heat across brass conduits. Sequenced targets (I → II → III) must be matched in order while water rises every 8 seconds.',
      colors: ['crimson', 'azure', 'emerald', 'amber', 'violet'],
      inkDuration: 92,
      waterInterval: 8,
      waterLevels: [720, 645, 560, 495, 435],
      hasSluice: true,
      sluicePos: { x: 1180, y: 175 },
      sluiceCooldown: 7,
      hasFinalSeal: false,
      coreDamageRate: 9.0,
      conduits: [
        ['k1', 'k2'],
        ['k1', 'k3'],
        ['k2', 'k3']
      ],
      kilns: [
        {
          id: 'k1',
          name: 'I. CRYPT FURNACE',
          x: 230,
          y: 325,
          w: 415,
          h: 200,
          startTemp: 34,
          heatRate: 2.0,
          sequenced: true,
          lever: { x: 438, y: 576, label: 'CRYPT LEVER' },
          targets: [
            { color: 'violet', rx: 195, ry: 108 },
            { color: 'crimson', rx: 280, ry: 108 },
            { color: 'azure', rx: 365, ry: 108 }
          ]
        },
        {
          id: 'k2',
          name: 'II. BASIN KILN',
          x: 680,
          y: 315,
          w: 415,
          h: 200,
          startTemp: 30,
          heatRate: 1.85,
          sequenced: false,
          lever: { x: 888, y: 562, label: 'BASIN LEVER' },
          targets: [
            { color: 'emerald', rx: 195, ry: 108 },
            { color: 'amber', rx: 280, ry: 108 },
            { color: 'violet', rx: 365, ry: 108 }
          ]
        },
        {
          id: 'k3',
          name: 'III. CROWN HEARTH',
          x: 445,
          y: 72,
          w: 465,
          h: 196,
          startTemp: 28,
          heatRate: 1.75,
          sequenced: true,
          lever: { x: 970, y: 170, label: 'CROWN LEVER' },
          targets: [
            { color: 'azure', rx: 185, ry: 104 },
            { color: 'emerald', rx: 262, ry: 104 },
            { color: 'crimson', rx: 339, ry: 104 },
            { color: 'amber', rx: 416, ry: 104 }
          ]
        }
      ]
    },
    {
      id: 4,
      number: 4,
      title: 'The Ancient Seal Master',
      difficulty: 'Expert',
      subtitle: 'Four Kilns • Tide 6s • Final Seal Activation',
      description:
        'Master the four-kiln mandala as tidewater surges every 6 seconds and marginalia ink fades swiftly. Stabilize all four kilns, then ignite the Ancient Parchment Seal!',
      colors: ['crimson', 'azure', 'emerald', 'amber', 'violet', 'teal'],
      inkDuration: 80,
      waterInterval: 6,
      waterLevels: [720, 645, 565, 500, 440],
      hasSluice: true,
      sluicePos: { x: 1182, y: 180 },
      sluiceCooldown: 6.5,
      hasFinalSeal: true,
      coreDamageRate: 10.5,
      conduits: [
        ['k1', 'k2'],
        ['k1', 'k3'],
        ['k2', 'k4'],
        ['k3', 'k4']
      ],
      kilns: [
        {
          id: 'k1',
          name: 'I. SALAMANDER CRYPT',
          x: 230,
          y: 344,
          w: 420,
          h: 186,
          startTemp: 34,
          heatRate: 2.15,
          sequenced: true,
          lever: { x: 440, y: 576, label: 'SEAL LEVER I' },
          targets: [
            { color: 'crimson', rx: 195, ry: 100 },
            { color: 'teal', rx: 280, ry: 100 },
            { color: 'amber', rx: 365, ry: 100 }
          ]
        },
        {
          id: 'k2',
          name: 'II. ABYSSAL BELLOWS',
          x: 685,
          y: 344,
          w: 420,
          h: 186,
          startTemp: 32,
          heatRate: 2.05,
          sequenced: false,
          lever: { x: 895, y: 576, label: 'SEAL LEVER II' },
          targets: [
            { color: 'azure', rx: 195, ry: 100 },
            { color: 'violet', rx: 280, ry: 100 },
            { color: 'emerald', rx: 365, ry: 100 }
          ]
        },
        {
          id: 'k3',
          name: 'III. SOLAR CRUCIBLE',
          x: 230,
          y: 72,
          w: 420,
          h: 186,
          startTemp: 28,
          heatRate: 1.9,
          sequenced: true,
          lever: { x: 440, y: 294, label: 'SEAL LEVER III' },
          targets: [
            { color: 'amber', rx: 195, ry: 100 },
            { color: 'crimson', rx: 280, ry: 100 },
            { color: 'violet', rx: 365, ry: 100 }
          ]
        },
        {
          id: 'k4',
          name: 'IV. AETHER ALTAR',
          x: 685,
          y: 72,
          w: 420,
          h: 186,
          startTemp: 28,
          heatRate: 1.95,
          sequenced: true,
          lever: { x: 895, y: 294, label: 'SEAL LEVER IV' },
          targets: [
            { color: 'teal', rx: 195, ry: 100 },
            { color: 'emerald', rx: 280, ry: 100 },
            { color: 'azure', rx: 365, ry: 100 }
          ]
        }
      ]
    }
  ];

  PG.LEVELS = LEVELS;
})(window);
