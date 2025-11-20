import React from "react";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-brand-cream transition-colors duration-300">
      {children}
      <footer className="bg-brand-surface py-6 mt-auto transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 dark:text-brand-dark/60 text-sm">
          &copy; 2025 APA Group.
        </div>
      </footer>
    </div>
  );
};

export default Layout;
