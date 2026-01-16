import React from 'react';

export interface ModifierProps {
  label: string;
  tooltip: string;
}

export function Modifier({ label, tooltip }: ModifierProps) {
  return (
    <span 
      className="inline-flex items-center px-2 py-1 rounded bg-blue-100 text-blue-800 text-sm mr-2 cursor-help"
      title={tooltip}
    >
      {label}
    </span>
  );
}
