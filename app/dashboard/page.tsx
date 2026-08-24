'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase-admin'; // illa unga client firebase config path
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';

export default function AdminDashboard() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Interview Form State
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [category, setCategory] = useState('technical'); // technical, government, robotics
  const [description, setDescription] = useState('');

  // Fetch Data from Firestore
  const fetchData = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'interviews'));
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setInterviews(data);
    } catch (error) {
      console.error('Error fetching interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle Add New Interview
  const handleAddInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'interviews'), {
        title,
        company,
        category, // 'technical' (roles), 'government', 'robotics'
        description,
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setCompany('');
      setDescription('');
      alert('New interview added successfully!');
      fetchData(); // Refresh list
    } catch (error) {
      console.error('Error adding interview:', error);
      alert('Failed to add interview');
    }
  };

  // Categorize Interviews
  const technicalInterviews = interviews.filter(item => item.category === 'technical' || !item.category);
  const governmentInterviews = interviews.filter(item => item.category === 'government');
  const roboticsInterviews = interviews.filter(item => item.category === 'robotics');

  if (loading) {
    return <div className="p-8 text-white">Loading database collections...</div>;
  }

  return (
    <div className="p-8 bg-gray-900 min-h-screen text-white">
      <h1 className="text-3xl font-bold mb-8">MockMate Admin Dashboard</h1>

      {/* Add New Interview Form */}
      <div className="bg-gray-800 p-6 rounded-lg mb-10 shadow-lg">
        <h2 className="text-xl font-semibold mb-4">Add New Company / Role Interview</h2>
        <form onSubmit={handleAddInterview} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Interview Title (e.g. Software Engineer)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="p-3 bg-gray-700 rounded border border-gray-600 focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Company Name (e.g. Google / TNPSC)"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="p-3 bg-gray-700 rounded border border-gray-600 focus:outline-none"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="p-3 bg-gray-700 rounded border border-gray-600 focus:outline-none"
          >
            <option value="technical">Interview Roles (Technical / Standard)</option>
            <option value="government">Government Interviews</option>
            <option value="robotics">Robotics / AI Mock Round</option>
          </select>
          <input
            type="text"
            placeholder="Short Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="p-3 bg-gray-700 rounded border border-gray-600 focus:outline-none"
          />
          <button
            type="submit"
            className="md:col-span-2 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded font-semibold transition"
          >
            Create Interview Session
          </button>
        </form>
      </div>

      {/* Display Sections */}
      <div className="space-y-10">
        {/* Technical / Interview Roles */}
        <div>
          <h3 className="text-2xl font-bold mb-4 text-blue-400">Interview Roles</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {technicalInterviews.map((item) => (
              <div key={item.id} className="bg-gray-800 p-4 rounded border border-gray-700">
                <h4 className="font-bold text-lg">{item.title}</h4>
                <p className="text-sm text-gray-400">Company: {item.company}</p>
                <p className="text-xs text-gray-500 mt-2">{item.description}</p>
              </div>
            ))}
            {technicalInterviews.length === 0 && <p className="text-gray-500">No roles found.</p>}
          </div>
        </div>

        {/* Government Interviews */}
        <div>
          <h3 className="text-2xl font-bold mb-4 text-green-400">Government Interviews</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {governmentInterviews.map((item) => (
              <div key={item.id} className="bg-gray-800 p-4 rounded border border-gray-700">
                <h4 className="font-bold text-lg">{item.title}</h4>
                <p className="text-sm text-gray-400">Department: {item.company}</p>
                <p className="text-xs text-gray-500 mt-2">{item.description}</p>
              </div>
            ))}
            {governmentInterviews.length === 0 && <p className="text-gray-500">No government interviews found.</p>}
          </div>
        </div>

        {/* Robotics Interviews */}
        <div>
          <h3 className="text-2xl font-bold mb-4 text-purple-400">Robotics Mock Interviews</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roboticsInterviews.map((item) => (
              <div key={item.id} className="bg-gray-800 p-4 rounded border border-gray-700">
                <h4 className="font-bold text-lg">{item.title}</h4>
                <p className="text-sm text-gray-400">Setup: {item.company}</p>
                <p className="text-xs text-gray-500 mt-2">{item.description}</p>
              </div>
            ))}
            {roboticsInterviews.length === 0 && <p className="text-gray-500">No robotics interviews found.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}