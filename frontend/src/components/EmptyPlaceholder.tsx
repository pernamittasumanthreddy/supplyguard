import React from 'react';

export const EmptyPlaceholder: React.FC<{ message: string }> = ({ message }) => (
  <div className="border border-dashed border-[#26342E] p-6 text-center text-xs text-[#8A928C]">
    {message}
  </div>
);
