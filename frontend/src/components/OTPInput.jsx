import React, { useRef, useState, useEffect } from 'react';

const OTPInput = ({ value = '', onChange, onComplete }) => {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef([]);

  // Sync internal digits if parent value changes (e.g. when cleared)
  useEffect(() => {
    const valStr = String(value || '');
    if (valStr === '') {
      setDigits(['', '', '', '', '', '']);
    } else {
      const newDigits = valStr.split('').slice(0, 6);
      while (newDigits.length < 6) newDigits.push('');
      setDigits(newDigits);
    }
  }, [value]);

  const handleChange = (index, val) => {
    // Only accept numeric inputs
    const cleanVal = val.replace(/[^0-9]/g, '').slice(-1);
    
    const newDigits = [...digits];
    newDigits[index] = cleanVal;
    setDigits(newDigits);

    const fullCode = newDigits.join('');
    if (onChange) onChange(fullCode);

    // Auto-focus next input
    if (cleanVal !== '' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when complete
    if (fullCode.length === 6 && onComplete) {
      onComplete(fullCode);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index] === '' && index > 0) {
        // Focus previous input if current is empty
        inputRefs.current[index - 1]?.focus();
        
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
        
        const fullCode = newDigits.join('');
        if (onChange) onChange(fullCode);
      } else {
        // Clear current value
        const newDigits = [...digits];
        newDigits[index] = '';
        setDigits(newDigits);
        
        const fullCode = newDigits.join('');
        if (onChange) onChange(fullCode);
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (pastedData.length > 0) {
      const newDigits = pastedData.split('');
      while (newDigits.length < 6) newDigits.push('');
      setDigits(newDigits);
      
      const fullCode = newDigits.join('');
      if (onChange) onChange(fullCode);

      // Focus last filled or last input
      const focusIndex = Math.min(pastedData.length, 5);
      inputRefs.current[focusIndex]?.focus();

      if (fullCode.length === 6 && onComplete) {
        onComplete(fullCode);
      }
    }
  };

  return (
    <div className="flex gap-2.5 justify-center" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          type="text"
          maxLength={1}
          value={digit}
          ref={(el) => (inputRefs.current[idx] = el)}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className="w-11 h-12 md:w-12 md:h-13 bg-gray-950 border border-gray-800 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-center text-lg font-bold text-gray-200 focus:outline-none transition-all"
        />
      ))}
    </div>
  );
};

export default OTPInput;
