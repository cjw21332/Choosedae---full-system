import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`overflow-hidden rounded-2xl border border-line bg-paper ${className}`}>{children}</div>
);

const CardHeader: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`border-b border-line px-5 py-4 ${className}`}>{children}</div>
);

const CardContent: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);

const CardFooter: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`border-t border-line px-5 py-4 ${className}`}>{children}</div>
);

export { Card, CardHeader, CardContent, CardFooter };
