import { useState } from 'react';

interface PatternLockProps {
  onPatternChange: (pattern: string) => void;
}

export default function PatternLock({ onPatternChange }: PatternLockProps) {
  const [selectedPoints, setSelectedPoints] = useState<number[]>([]);

  const togglePoint = (index: number) => {
    let newPoints;
    if (selectedPoints.includes(index)) {
      newPoints = selectedPoints.filter(p => p !== index);
    } else {
      newPoints = [...selectedPoints, index];
    }
    setSelectedPoints(newPoints);
    onPatternChange(newPoints.join('-'));
  };

  const clear = () => {
    setSelectedPoints([]);
    onPatternChange('');
  };

  return (
    <div className="flex flex-col items-center py-2 space-y-3">
      <div className="grid grid-cols-3 gap-6 bg-slate-900 p-6 rounded-2xl border-4 border-slate-800 shadow-inner">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            onClick={() => togglePoint(i)}
            className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-all ${
              selectedPoints.includes(i)
                ? 'bg-blue-500 border-blue-300 shadow-[0_0_10px_rgba(59,130,246,0.8)] scale-125'
                : 'bg-slate-700 border-slate-600'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between w-full text-xs">
        <span className="text-slate-500 font-semibold">
          Trazado: <b className="text-blue-600">{selectedPoints.join(' → ') || '-'}</b>
        </span>
        <button type="button" onClick={clear} className="text-rose-500 font-bold hover:underline">Reiniciar</button>
      </div>
    </div>
  );
}
