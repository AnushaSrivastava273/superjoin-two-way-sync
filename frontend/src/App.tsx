import axios from 'axios';
import { AlertCircle, CheckCircle2, Database, Plus, RefreshCw, Table } from 'lucide-react';
import { useEffect, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:3001';

interface InventoryItem {
    id: number;
    name: string;
    quantity: number;
    price: string;
    updated_at: string;
}

function App() {
    const [data, setData] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [newItem, setNewItem] = useState({ name: '', quantity: 0, price: '' });

    const fetchData = async () => {
        try {
            const response = await axios.get(`${API_URL}/data/inventory`);
            setData(response.data);
        } catch (err) {
            console.error('Fetch error:', err);
        }
    };

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            await axios.post(`${API_URL}/sync/db-to-sheets`);
            await fetchData();
        } catch (err) {
            console.error('Sync error:', err);
        } finally {
            setIsSyncing(false);
        }
    };

    const addItem = async () => {
        try {
            await axios.post(`${API_URL}/data/inventory`, newItem);
            setShowModal(false);
            setNewItem({ name: '', quantity: 0, price: '' });
            fetchData();
        } catch (err) {
            console.error('Add error:', err);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Poll for UI updates
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="container">
            <header>
                <div>
                    <h1>SuperJoin Sync</h1>
                    <p style={{ color: '#94a3b8' }}>Real-time 2-way synchronization between MySQL & Google Sheets</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn btn-outline" onClick={handleSync} disabled={isSyncing}>
                        <RefreshCw size={18} className={isSyncing ? 'spin' : ''} style={{ marginRight: '0.5rem' }} />
                        {isSyncing ? 'Syncing...' : 'Force Resync'}
                    </button>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={18} style={{ marginRight: '0.5rem' }} />
                        Add Record
                    </button>
                </div>
            </header>

            <div className="dashboard-grid">
                <div className="panel">
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <Database size={20} color="#6366f1" style={{ marginRight: '0.75rem' }} />
                        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Live Database View (inventory)</h2>
                    </div>

                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Quantity</th>
                                    <th>Price</th>
                                    <th>Last Modified</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.map((item) => (
                                    <tr key={item.id}>
                                        <td>#{item.id}</td>
                                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                                        <td>{item.quantity}</td>
                                        <td>${item.price}</td>
                                        <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                            {new Date(item.updated_at).toLocaleString()}
                                        </td>
                                        <td>
                                            <span className="status-badge status-synced">
                                                <CheckCircle2 size={12} style={{ marginRight: '4px' }} />
                                                Synced
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="panel">
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <Table size={20} color="#ec4899" style={{ marginRight: '0.75rem' }} />
                        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Sync Status</h2>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.75rem' }}>
                            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Google Sheets ID</div>
                            <div style={{ fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>{localStorage.getItem('SPREADSHEET_ID') || 'Connected'}</div>
                        </div>

                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.75rem' }}>
                            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Sync Engine</div>
                            <div style={{ color: '#4ade80', fontWeight: 600 }}>Operational</div>
                        </div>

                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.75rem' }}>
                            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Last Sync Source</div>
                            <div style={{ fontWeight: 600 }}>Hybrid (Polling + Webhook)</div>
                        </div>
                    </div>

                    <div style={{ marginTop: '2rem', fontSize: '0.85rem', color: '#94a3b8' }}>
                        <p><AlertCircle size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> 2-way sync active. Edits in Sheet or DB will propagate within seconds.</p>
                    </div>
                </div>
            </div>

            {showModal && (
                <div className="modal">
                    <div className="panel" style={{ width: '400px' }}>
                        <h2>Add New Record</h2>
                        <div className="input-group">
                            <label>Product Name</label>
                            <input type="text" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} />
                        </div>
                        <div className="input-group">
                            <label>Quantity</label>
                            <input type="number" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) })} />
                        </div>
                        <div className="input-group">
                            <label>Price</label>
                            <input type="text" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                            <button className="btn btn-primary" onClick={addItem}>Save</button>
                            <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
