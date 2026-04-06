import React from 'react';

const countryCodes = [
    { code: '+91', name: 'India', flag: '🇮🇳' },
    { code: '+1', name: 'USA', flag: '🇺🇸' },
    { code: '+44', name: 'UK', flag: '🇬🇧' },
    { code: '+971', name: 'UAE', flag: '🇦🇪' },
    { code: '+966', name: 'Saudi Arabia', flag: '🇸🇦' },
    { code: '+61', name: 'Australia', flag: '🇦🇺' },
    { code: '+1', name: 'Canada', flag: '🇨🇦' },
    { code: '+65', name: 'Singapore', flag: '🇸🇬' },
    { code: '+49', name: 'Germany', flag: '🇩🇪' },
    { code: '+33', name: 'France', flag: '🇫🇷' },
    { code: '+81', name: 'Japan', flag: '🇯🇵' },
    { code: '+82', name: 'South Korea', flag: '🇰🇷' },
    { code: '+7', name: 'Russia', flag: '🇷🇺' },
    { code: '+34', name: 'Spain', flag: '🇪🇸' },
    { code: '+39', name: 'Italy', flag: '🇮🇹' },
    { code: '+55', name: 'Brazil', flag: '🇧🇷' },
    { code: '+27', name: 'South Africa', flag: '🇿🇦' },
    { code: '+60', name: 'Malaysia', flag: '🇲🇾' },
    { code: '+66', name: 'Thailand', flag: '🇹🇭' },
    { code: '+62', name: 'Indonesia', flag: '🇮🇩' },
    { code: '+84', name: 'Vietnam', flag: '🇻🇳' },
    { code: '+63', name: 'Philippines', flag: '🇵🇭' },
    { code: '+852', name: 'Hong Kong', flag: '🇭🇰' },
    { code: '+886', name: 'Taiwan', flag: '🇹🇼' },
    { code: '+94', name: 'Sri Lanka', flag: '🇱🇰' },
    { code: '+880', name: 'Bangladesh', flag: '🇧🇩' },
    { code: '+92', name: 'Pakistan', flag: '🇵🇰' },
    { code: '+977', name: 'Nepal', flag: '🇳🇵' },
    { code: '+960', name: 'Maldives', flag: '🇲🇻' },
    { code: '+974', name: 'Qatar', flag: '🇶🇦' },
    { code: '+965', name: 'Kuwait', flag: '🇰🇼' },
    { code: '+968', name: 'Oman', flag: '🇴🇲' },
    { code: '+973', name: 'Bahrain', flag: '🇧🇭' },
    { code: '+20', name: 'Egypt', flag: '🇪🇬' },
    { code: '+90', name: 'Turkey', flag: '🇹🇷' },
    { code: '+31', name: 'Netherlands', flag: '🇳🇱' },
    { code: '+41', name: 'Switzerland', flag: '🇨🇭' },
    { code: '+46', name: 'Sweden', flag: '🇸🇪' },
    { code: '+47', name: 'Norway', flag: '🇳🇴' },
    { code: '+45', name: 'Denmark', flag: '🇩🇰' },
    { code: '+353', name: 'Ireland', flag: '🇮🇪' },
    { code: '+64', name: 'New Zealand', flag: '🇳🇿' },
];

const PhoneInput = ({ value = '', onChange, name, placeholder, required = false, disabled = false }) => {
    // Split value into country code and number
    // Value is expected to be in format "+XXYYYYYYYYYY"
    let countryCode = '+91';
    let phoneNumber = value || '';

    if (value && value.startsWith('+')) {
        // Try to match longest country code
        const sortedCodes = [...countryCodes].sort((a, b) => b.code.length - a.code.length);
        const match = sortedCodes.find(c => value.startsWith(c.code));
        if (match) {
            countryCode = match.code;
            phoneNumber = value.slice(match.code.length);
        }
    } else if (value && !value.startsWith('+')) {
        // If it doesn't start with +, assume it's just the number and default to +91
        countryCode = '+91';
        phoneNumber = value;
    }

    const handleCountryChange = (e) => {
        const newCode = e.target.value;
        const newValue = newCode + phoneNumber;
        onChange({ target: { name, value: newValue } });
    };

    const handleNumberChange = (e) => {
        const newNumber = e.target.value.replace(/[^0-9]/g, ''); // Only allow numbers
        const newValue = countryCode + newNumber;
        onChange({ target: { name, value: newValue } });
    };

    return (
        <div className="phone-input-container">
            <select 
                className="country-select" 
                value={countryCode} 
                onChange={handleCountryChange}
                disabled={disabled}
            >
                {countryCodes.map((c, i) => (
                    <option key={`${c.code}-${i}`} value={c.code}>
                        {c.flag} {c.code}
                    </option>
                ))}
            </select>
            <input
                type="tel"
                className="phone-number-input"
                name={name}
                value={phoneNumber}
                onChange={handleNumberChange}
                placeholder={placeholder || 'Phone Number'}
                required={required}
                disabled={disabled}
            />
        </div>
    );
};

export default PhoneInput;
