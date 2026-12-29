const STORAGE_KEY = 'colchon3d_state_v1';

export const DEFAULT_STATE = {
  config: {
    intervalMonths: 3,
  },
  currentQuaternion: [0, 0, 0, 1],
  nextStepIndex: 0,
  history: [],
};

function cloneDefaultState() {
  return {
    config: { ...DEFAULT_STATE.config },
    currentQuaternion: [...DEFAULT_STATE.currentQuaternion],
    nextStepIndex: 0,
    history: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultState();
    const parsed = JSON.parse(raw);

    const intervalMonths = Math.max(
      1,
      Math.min(24, Number(parsed?.config?.intervalMonths) || 3)
    );
    const currentQuaternion =
      Array.isArray(parsed?.currentQuaternion) &&
      parsed.currentQuaternion.length === 4 &&
      parsed.currentQuaternion.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? parsed.currentQuaternion
        : [0, 0, 0, 1];
    const nextStepIndex = Number.isInteger(parsed?.nextStepIndex)
      ? Math.max(0, parsed.nextStepIndex)
      : 0;
    const history = Array.isArray(parsed?.history) ? parsed.history : [];

    return {
      config: { intervalMonths },
      currentQuaternion,
      nextStepIndex,
      history,
    };
  } catch {
    return cloneDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar errores de cuota o modo privado restringido
  }
}

const ROTATION_CYCLE = [
  {
    stepNumber: 1,
    direction: 'spin-right',
    angle: 180,
    shortLabel: 'Girar 180° en redondo (Cara 1)',
    label: 'Girar 180° en redondo (Cara 1: cabecera ↔ pies)',
    instruction: 'Manteniendo Cara 1 arriba, gira el colchón en plano: la cabecera pasa a los pies.',
  },
  {
    stepNumber: 2,
    direction: 'right',
    angle: 180,
    shortLabel: 'Voltear 180° a Cara 2',
    label: 'Voltear 180° de costado (pasar a Cara 2)',
    instruction: 'Da vuelta el colchón de costado para pasar a dormir sobre la Cara 2.',
  },
  {
    stepNumber: 3,
    direction: 'spin-right',
    angle: 180,
    shortLabel: 'Girar 180° en redondo (Cara 2)',
    label: 'Girar 180° en redondo (Cara 2: cabecera ↔ pies)',
    instruction: 'Con Cara 2 hacia arriba, vuelve a girar 180° en plano (cabecera ↔ pies).',
  },
  {
    stepNumber: 4,
    direction: 'right',
    angle: 180,
    shortLabel: 'Voltear 180° a Cara 1',
    label: 'Voltear 180° de costado (volver a Cara 1)',
    instruction: 'Voltea el colchón de costado para volver a la Cara 1 y completar el ciclo.',
  },
];

export function getRotationCycle(state) {
  const steps = ROTATION_CYCLE;
  const currentIndex = state.nextStepIndex % steps.length;

  return {
    steps,
    currentIndex,
    totalSteps: steps.length,
    currentStep: steps[currentIndex],
  };
}

export function getRecommendedMove(state) {
  return getRotationCycle(state).currentStep;
}

/**
 * Determina el próximo movimiento recomendado en el ciclo de 4 posiciones
 * según la orientación actual del colchón (Cara 1/2 y Cabecera Atrás/Frente).
 */
export function getNextMoveForOrientation(topFace, headDirection) {
  if (topFace === 'Cara 1' && headDirection === 'Frente') {
    return {
      action: 'flip-side',
      label: 'Voltear costado (Cara 1 ↔ Cara 2)',
      detail: 'Da vuelta el colchón de costado para pasar a dormir sobre la Cara 2.',
    };
  }
  if (topFace === 'Cara 2' && headDirection === 'Frente') {
    return {
      action: 'spin',
      label: 'Girar 180° (Cabecera ↔ Pies)',
      detail: 'Con Cara 2 arriba, gira el colchón en plano para volver la cabecera atrás.',
    };
  }
  if (topFace === 'Cara 2' && headDirection === 'Atrás') {
    return {
      action: 'flip-side',
      label: 'Voltear costado (Cara 1 ↔ Cara 2)',
      detail: 'Voltea el colchón de costado para volver a la Cara 1 y completar el ciclo.',
    };
  }
  // Por defecto (Cara 1 · Cabecera Atrás u otra orientación inicial)
  return {
    action: 'spin',
    label: 'Girar 180° (Cabecera ↔ Pies)',
    detail: 'Manteniendo Cara 1 arriba, gira el colchón en plano: la cabecera pasa a los pies.',
  };
}

export function computeNextDateISO(dateISO, intervalMonths = 3) {
  const baseDate = new Date(dateISO);
  if (Number.isNaN(baseDate.getTime())) return null;
  return addMonths(baseDate, intervalMonths).toISOString();
}

function addMonths(date, months) {
  const result = new Date(date.getTime());
  const originalDay = result.getDate();
  result.setMonth(result.getMonth() + months);
  if (result.getDate() < originalDay) {
    result.setDate(0);
  }
  return result;
}

export function formatShortDate(dateISO) {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return 'Fecha desconocida';
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeDays(dateISO) {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startToday - startDate) / 86400000);

  if (diffDays <= 0) return 'hoy';
  if (diffDays === 1) return 'hace 1 día';
  return `hace ${diffDays} días`;
}

export function getScheduleStatus(state) {
  if (!state.history.length) {
    return {
      level: 'empty',
      badgeText: 'Sin registros aún',
      detailText: 'Aplica una rotación y guárdala para iniciar el seguimiento.',
      lastEntry: null,
      nextDateISO: null,
    };
  }

  const lastEntry = state.history[0];
  const lastDate = new Date(lastEntry.dateISO);
  const nextDate = addMonths(lastDate, state.config.intervalMonths);

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startNext = new Date(
    nextDate.getFullYear(),
    nextDate.getMonth(),
    nextDate.getDate()
  );
  const daysRemaining = Math.round((startNext - startToday) / 86400000);

  if (daysRemaining <= 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      level: 'due',
      badgeText:
        overdue === 0
          ? '¡Toca rotar hoy!'
          : `¡Toca rotar! (${overdue} día${overdue === 1 ? '' : 's'} de atraso)`,
      detailText: `Programada para el ${formatShortDate(nextDate.toISOString())}`,
      lastEntry,
      nextDateISO: nextDate.toISOString(),
    };
  }

  if (daysRemaining <= 10) {
    return {
      level: 'soon',
      badgeText: `Próxima en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}`,
      detailText: `Toca el ${formatShortDate(nextDate.toISOString())}`,
      lastEntry,
      nextDateISO: nextDate.toISOString(),
    };
  }

  return {
    level: 'ok',
    badgeText: `Al día · Próxima en ${daysRemaining} días`,
    detailText: `Toca el ${formatShortDate(nextDate.toISOString())}`,
    lastEntry,
    nextDateISO: nextDate.toISOString(),
  };
}

export function exportStateAsJson(state) {
  return JSON.stringify(state, null, 2);
}

export function parseImportedState(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !parsed.config) {
    throw new Error('Formato de respaldo no válido.');
  }
  const intervalMonths = Math.max(
    1,
    Math.min(24, Number(parsed.config.intervalMonths) || 3)
  );
  const currentQuaternion =
    Array.isArray(parsed.currentQuaternion) &&
    parsed.currentQuaternion.length === 4
      ? parsed.currentQuaternion.map(Number)
      : [0, 0, 0, 1];
  const nextStepIndex = Number.isInteger(parsed.nextStepIndex)
    ? Math.max(0, parsed.nextStepIndex)
    : 0;
  const history = Array.isArray(parsed.history) ? parsed.history : [];

  return {
    config: { intervalMonths },
    currentQuaternion,
    nextStepIndex,
    history,
  };
}
