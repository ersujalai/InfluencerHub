import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

const BackButton = ({ className = '', ...props }) => {
  return (
    <Link
      to="/"
      className={`absolute top-6 left-6 flex items-center justify-center w-10 h-10 rounded-xl border border-gray-800/80 hover:border-indigo-500/50 hover:bg-indigo-500/5 text-gray-400 hover:text-indigo-400 transition-all duration-200 active:scale-95 select-none z-20 ${className}`}
      title="Back to Home"
      {...props}
    >
      <FiArrowLeft className="w-5 h-5" />
    </Link>
  );
};

export default BackButton;
