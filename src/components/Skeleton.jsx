import React from "react";

export const CardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden p-4 flex flex-col h-full animate-pulse">
    <div className="w-full h-48 bg-gray-200 rounded-xl mb-4 skeleton"></div>
    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2 skeleton"></div>
    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2 skeleton"></div>
    <div className="h-4 bg-gray-200 rounded w-full mb-4 skeleton"></div>
    <div className="h-4 bg-gray-200 rounded w-5/6 mb-4 skeleton"></div>
    <div className="mt-auto flex justify-between items-center">
      <div className="h-6 bg-gray-200 rounded w-1/3 skeleton"></div>
      <div className="h-10 bg-gray-200 rounded-lg w-1/4 skeleton"></div>
    </div>
  </div>
);

export const ListSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="flex items-center space-x-4 bg-white p-4 rounded-xl border border-gray-100">
        <div className="w-16 h-16 bg-gray-200 rounded-xl skeleton"></div>
        <div className="flex-1 space-y-2 py-1">
          <div className="h-4 bg-gray-200 rounded w-1/4 skeleton"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 skeleton"></div>
        </div>
      </div>
    ))}
  </div>
);

export const DetailSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto p-4 animate-pulse">
    <div className="h-80 bg-gray-200 rounded-2xl skeleton"></div>
    <div className="space-y-4">
      <div className="h-8 bg-gray-200 rounded w-3/4 skeleton"></div>
      <div className="h-4 bg-gray-200 rounded w-1/4 skeleton"></div>
      <div className="h-4 bg-gray-200 rounded w-full skeleton"></div>
      <div className="h-4 bg-gray-200 rounded w-5/6 skeleton"></div>
      <div className="h-20 bg-gray-100 rounded-xl skeleton"></div>
      <div className="h-12 bg-gray-200 rounded-xl w-1/2 skeleton"></div>
    </div>
  </div>
);
