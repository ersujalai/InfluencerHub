import React from 'react';
import logoIcon from '../assets/logo_icon.png';

const Logo = ({ expanded = true, className = '', ...props }) => {
  return (
    <div className={`flex items-center gap-3 transition-all duration-300 ${className}`} {...props}>
      <img 
        src={logoIcon} 
        alt="InfluencerHub Logo Icon" 
        className={`object-contain transition-all duration-300 ease-in-out ${
          expanded ? 'h-9 w-9' : 'h-12 w-12'
        }`}
      />
      <span 
        className={`bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent font-extrabold text-xl tracking-tight whitespace-nowrap transition-all duration-300 ease-in-out ${
          expanded 
            ? 'opacity-100 max-w-[200px] translate-x-0' 
            : 'opacity-0 max-w-0 -translate-x-4 pointer-events-none overflow-hidden'
        }`}
      >
        InfluencerHub
      </span>
    </div>
  );
};

export default Logo;
