
import React from 'react';
import Spinner from './Spinner';

interface GoogleAuthButtonProps {
    mode: 'login' | 'signup';
    onClick: () => void;
    isSubmitting: boolean;
    disabled?: boolean;
}

const GoogleIcon: React.FC = () => (
    <svg className="w-5 h-5" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z"></path><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.222 0-9.519-3.486-11.188-8.166l-6.57 4.818C9.656 39.663 16.318 44 24 44z"></path></svg>
);

const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({ mode, onClick, isSubmitting, disabled }) => {
    const buttonText = mode === 'login' ? 'Sign in with Google' : 'Sign up with Google';
    const finalDisabled = disabled || isSubmitting;

    return (
        <button
            onClick={onClick}
            disabled={finalDisabled}
            className="w-full flex items-center justify-center gap-3 px-4 py-2 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-75 disabled:cursor-wait"
        >
            {isSubmitting ? (
                <Spinner size="small" />
            ) : (
                <GoogleIcon />
            )}
            <span>{isSubmitting ? 'Redirecting...' : buttonText}</span>
        </button>
    );
};

export default GoogleAuthButton;
