import React, { useState } from 'react';
import Layout from './Layout';
import Dashboard from './Dashboard';
import History from './History';
import Statistics from './Statistics';
import Settings from './Settings';
import AddEntryModal from './AddEntryModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ฟังก์ชันสลับหน้าจอ
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'stats': return <Statistics />;
      case 'history': return <History />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <>
      <Layout 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onOpenAddModal={() => setIsModalOpen(true)}
      >
        {renderContent()}
      </Layout>

      <AddEntryModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}