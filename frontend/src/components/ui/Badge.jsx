const variants = {
    success: 'bg-green-100 text-green-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
    neutral: 'bg-slate-100 text-slate-600'
}

export const Badge = ({
    children,
    variant = 'neutral'
}) => {
    return (
        <span
            className={`
        inline-flex items-center gap-1.5
        rounded-full px-2.5 py-1
        text-xs font-medium
        ${variants[variant] ?? variants.neutral}
      `}
        >
            <span
                className="size-1.5 rounded-full bg-current"
                aria-hidden="true"
            />

            {children}
        </span>
    )
}