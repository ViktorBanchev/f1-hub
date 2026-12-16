import { useState } from 'react';

export default function Avatar({ src, username = '', className = 'w-10 h-10', textClass = 'text-xs' }) {
    const [hasError, setHasError] = useState(false);

    const initial = username?.trim()?.[0]?.toUpperCase() || 'U';

    if (!src || hasError) {
        return (
            <div
                className={`${className} rounded-full bg-[#15151e] border border-[#e10600]/60 text-white flex items-center justify-center font-black italic uppercase shrink-0 select-none ${textClass}`}
                title={username}
            >
                {initial}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={username}
            onError={() => setHasError(true)}
            className={`${className} rounded-full object-cover shrink-0`}
        />
    );
}
