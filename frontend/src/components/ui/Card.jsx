
export const Card = ({
    children,
    className = ''
}) => {
    return (
        <div
            className={`
        bg-surface border border-border
        rounded-card shadow-card p-5
        ${className}
      `}
        >
            {children}
        </div>
    )
}