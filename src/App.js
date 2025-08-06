import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { 
  FaWifi, 
  FaMapMarkerAlt, 
  FaExclamationTriangle, 
  FaInfoCircle, 
  FaCheck, 
  FaCalendarAlt, 
  FaMicrophone, 
  FaStop, 
  FaPlay, 
  FaBarcode, 
  FaDownload,
  FaBell,
  FaHome,
  FaTasks,
  FaHistory,
  FaCog
} from 'react-icons/fa';
import { MdWifiOff as FaWifiOff} from 'react-icons/md';
import { Html5QrcodeScanner } from 'html5-qrcode';
import jsPDF from 'jspdf';

const App = () => {
  // State management
  const [pickups, setPickups] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSync, setLastSync] = useState(new Date());
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [newScheduleDate, setNewScheduleDate] = useState('');
  const [newScheduleTime, setNewScheduleTime] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [scannedSample, setScannedSample] = useState(null);
  const [agentName] = useState('Agent #1234');
  const [activeTab, setActiveTab] = useState('today');
  
  // Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const scannerRef = useRef(null);

  // Initialize with mock data
  useEffect(() => {
    const mockPickups = [
      {
        id: '1',
        location: 'City General Hospital',
        address: '123 Main St, City',
        scheduledTime: '08:00 - 09:00 AM',
        samples: [
          { id: 's1', type: 'Blood', status: 'pending', patient: 'John Doe', barcode: 'SAMP001' },
          { id: 's2', type: 'Urine', status: 'pending', patient: 'Jane Smith', barcode: 'SAMP002' }
        ],
        contactPerson: 'Dr. Williams',
        contactNumber: '555-0101',
        specialInstructions: 'Use back entrance after 8:30 AM',
        voiceNote: null
      },
      {
        id: '2',
        location: 'Sunshine Clinic',
        address: '456 Oak Ave, City',
        scheduledTime: '10:00 - 11:00 AM',
        samples: [
          { id: 's3', type: 'Blood', status: 'pending', patient: 'Robert Johnson', barcode: 'SAMP003' }
        ],
        contactPerson: 'Nurse Parker',
        contactNumber: '555-0202',
        specialInstructions: 'Park in designated area only',
        voiceNote: null
      },
      {
        id: '3',
        location: 'Home Visit - 789 Pine Rd',
        address: '789 Pine Rd, City',
        scheduledTime: '02:00 - 03:00 PM',
        samples: [
          { id: 's4', type: 'Saliva', status: 'pending', patient: 'Maria Garcia', barcode: 'SAMP004' },
          { id: 's5', type: 'Blood', status: 'pending', patient: 'Maria Garcia', barcode: 'SAMP005' }
        ],
        contactPerson: 'Patient',
        contactNumber: '555-0303',
        specialInstructions: 'Ring bell twice',
        voiceNote: null
      }
    ];
    
    setPickups(mockPickups);

    // Setup notification permission
    if ('Notification' in window) {
      Notification.requestPermission();
    }

    // Setup network simulation
    const interval = setInterval(() => {
      setIsOnline(Math.random() > 0.3);
      if (isOnline) setLastSync(new Date());
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  // Sample collection toggle
  const handleSampleToggle = (pickupId, sampleId) => {
    setPickups(prevPickups => 
      prevPickups.map(pickup => {
        if (pickup.id === pickupId) {
          const updatedSamples = pickup.samples.map(sample => {
            if (sample.id === sampleId) {
              return {
                ...sample,
                status: sample.status === 'collected' ? 'pending' : 'collected',
                collectedTime: sample.status === 'collected' ? null : new Date().toLocaleTimeString()
              };
            }
            return sample;
          });
          
          return { ...pickup, samples: updatedSamples };
        }
        return pickup;
      })
    );
  };

  // Issue reporting
  const handleReportIssue = (pickupId, voiceNoteUrl = null) => {
    const issueText = voiceNoteUrl ? 'Voice note recorded' : window.prompt('Describe the issue you encountered:');
    if (issueText || voiceNoteUrl) {
      setPickups(prevPickups => 
        prevPickups.map(pickup => {
          if (pickup.id === pickupId) {
            return { 
              ...pickup, 
              issue: issueText,
              issueReportedAt: new Date().toLocaleTimeString(),
              issueStatus: 'pending',
              voiceNote: voiceNoteUrl || pickup.voiceNote
            };
          }
          return pickup;
        })
      );
      if (!voiceNoteUrl) alert('Issue reported successfully');
    }
  };

  // Voice recording functions
  const startRecording = async (pickupId) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current);
        const audioUrl = URL.createObjectURL(audioBlob);
        setAudioURL(audioUrl);
        handleReportIssue(pickupId, audioUrl);
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Microphone access denied. Please enable microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  // Issue resolution
  const handleMarkAsFixed = (pickupId) => {
    setPickups(prevPickups => 
      prevPickups.map(pickup => {
        if (pickup.id === pickupId) {
          return { 
            ...pickup, 
            issueStatus: 'resolved',
            resolution: 'Fixed at ' + new Date().toLocaleTimeString()
          };
        }
        return pickup;
      })
    );
  };

  const handleOpenReschedule = (pickup) => {
    setSelectedPickup(pickup);
    setShowRescheduleModal(true);
  };

  const handleReschedule = () => {
    if (!newScheduleDate || !newScheduleTime) {
      alert('Please select both date and time');
      return;
    }

    setPickups(prevPickups => 
      prevPickups.map(pickup => {
        if (pickup.id === selectedPickup.id) {
          return { 
            ...pickup, 
            issueStatus: 'rescheduled',
            resolution: `Rescheduled to ${newScheduleDate} at ${newScheduleTime}`,
            scheduledTime: `${newScheduleTime} on ${newScheduleDate}`
          };
        }
        return pickup;
      })
    );

    setShowRescheduleModal(false);
    setSelectedPickup(null);
    setNewScheduleDate('');
    setNewScheduleTime('');
  };

  // Barcode scanning
  const startScanner = (pickupId) => {
    setShowScanner(true);
    setSelectedPickup(pickups.find(p => p.id === pickupId));
    
    scannerRef.current = new Html5QrcodeScanner(
      'scanner-container',
      { fps: 10, qrbox: 250 },
      false
    );
    
    scannerRef.current.render(onScanSuccess, onScanFailure);
  };

  const onScanSuccess = (decodedText) => {
    const matchingSample = selectedPickup.samples.find(
      sample => sample.barcode === decodedText
    );
    
    if (matchingSample) {
      setScannedSample(matchingSample);
      alert(`Sample ${matchingSample.type} for ${matchingSample.patient} matched!`);
      handleSampleToggle(selectedPickup.id, matchingSample.id);
    } else {
      alert('No matching sample found for this barcode!');
    }
    
    stopScanner();
  };

  const onScanFailure = (error) => {
    console.warn('Scan error:', error);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(error => {
        console.error('Failed to clear scanner:', error);
      });
      setShowScanner(false);
    }
  };

  // Location capture
  const handleLocationCapture = (pickupId) => {
    alert('GPS coordinates have been recorded for this pickup.');
    
    setPickups(prevPickups => 
      prevPickups.map(pickup => {
        if (pickup.id === pickupId) {
          return { 
            ...pickup, 
            locationCaptured: true,
            locationTimestamp: new Date().toLocaleTimeString()
          };
        }
        return pickup;
      })
    );
  };

  // Notifications
  const sendReminderNotification = (pickup) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`Pickup Reminder: ${pickup.location}`, {
        body: `Scheduled for ${pickup.scheduledTime}\nAddress: ${pickup.address}`,
        icon: '/logo.png',
        tag: `reminder-${pickup.id}`
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(`Pickup Reminder: ${pickup.location}`, {
            body: `Scheduled for ${pickup.scheduledTime}\nAddress: ${pickup.address}`,
            icon: '/logo.png',
            tag: `reminder-${pickup.id}`
          });
        }
      });
    }
  };

  // PDF Receipt generation
  const generateReceipt = (pickup) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(40, 53, 147);
    doc.text('SAMPLE COLLECTION RECEIPT', 105, 20, null, null, 'center');
    
    // Collection Details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Location: ${pickup.location}`, 20, 50);
    doc.text(`Address: ${pickup.address}`, 20, 60);
    doc.text(`Collection Date: ${new Date().toLocaleDateString()}`, 20, 70);
    doc.text(`Collection Time: ${new Date().toLocaleTimeString()}`, 20, 80);
    
    // Collected Samples
    doc.setFontSize(14);
    doc.text('Collected Samples:', 20, 100);
    
    doc.setFontSize(12);
    let yPosition = 110;
    pickup.samples.forEach(sample => {
      if (sample.status === 'collected') {
        doc.text(`• ${sample.type} Sample`, 25, yPosition);
        doc.text(`Patient: ${sample.patient}`, 40, yPosition + 7);
        doc.text(`ID: ${sample.id}`, 40, yPosition + 14);
        yPosition += 25;
      }
    });
    
    // Footer
    doc.setFontSize(12);
    doc.text(`Collected by: ${agentName}`, 20, yPosition + 20);
    doc.setTextColor(40, 53, 147);
    doc.setFontSize(10);
    doc.text('Thank you for your cooperation!', 105, yPosition + 40, null, null, 'center');
    doc.text('This is an official receipt of sample collection', 105, yPosition + 45, null, null, 'center');
    
    // Save PDF
    doc.save(`receipt_${pickup.location.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  return (
    <div className="app-container">
      {/* Top Navigation Bar */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">SampleCollect</h1>
          <div className="network-status">
            {isOnline ? <FaWifi className="online-icon" /> : <FaWifiOff className="offline-icon" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
            <span className="last-sync">Last sync: {lastSync.toLocaleTimeString()}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Side Navigation */}
        <nav className="side-nav">
          <button 
            className={`nav-button ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            <FaHome className="nav-icon" />
            <span>Today's Pickups</span>
          </button>
          <button 
            className={`nav-button ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <FaTasks className="nav-icon" />
            <span>My Tasks</span>
          </button>
          <button 
            className={`nav-button ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <FaHistory className="nav-icon" />
            <span>History</span>
          </button>
          <button 
            className={`nav-button ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <FaCog className="nav-icon" />
            <span>Settings</span>
          </button>
        </nav>

        {/* Content Section */}
        <section className="content-section">
          <h2 className="section-title">Today's Pickups</h2>
          
          {/* Pickup Cards */}
          <div className="pickups-grid">
            {pickups.map(pickup => (
              <div key={pickup.id} className="pickup-card">
                <div className="card-header">
                  <h3 className="location">{pickup.location}</h3>
                  <div className="header-actions">
                    <button 
                      onClick={() => handleLocationCapture(pickup.id)}
                      className="icon-button"
                      title="Capture Location"
                    >
                      <FaMapMarkerAlt />
                    </button>
                    <span className="time-badge">{pickup.scheduledTime}</span>
                  </div>
                </div>

                <div className="card-body">
                  <div className="info-row">
                    <span className="info-label">Address:</span>
                    <span className="info-value">{pickup.address}</span>
                  </div>

                  {pickup.specialInstructions && (
                    <div className="special-instructions">
                      <FaInfoCircle className="info-icon" />
                      <p>{pickup.specialInstructions}</p>
                    </div>
                  )}

                  <div className="contact-info">
                    <div className="info-row">
                      <span className="info-label">Contact:</span>
                      <span className="info-value">{pickup.contactPerson}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Phone:</span>
                      <span className="info-value">{pickup.contactNumber}</span>
                    </div>
                  </div>

                  {/* Samples List */}
                  <div className="samples-section">
                    <h4 className="subsection-title">Samples to Collect</h4>
                    <button 
                      onClick={() => startScanner(pickup.id)}
                      className="scan-button"
                    >
                      <FaBarcode /> Scan Sample
                    </button>

                    <div className="samples-list">
                      {pickup.samples.map(sample => (
                        <div key={sample.id} className="sample-item">
                          <div className="sample-info">
                            <span className="sample-type">{sample.type}</span>
                            <span className="sample-patient">{sample.patient}</span>
                            <span className={`sample-status ${sample.status}`}>
                              {sample.status === 'collected' 
                                ? `Collected at ${sample.collectedTime}` 
                                : `Pending (ID: ${sample.id})`}
                            </span>
                          </div>
                          <label className="toggle-switch">
                            <input 
                              type="checkbox" 
                              onChange={() => handleSampleToggle(pickup.id, sample.id)}
                              checked={sample.status === 'collected'}
                            />
                            <span className="slider"></span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Issue Reporting */}
                  <div className="issue-section">
                    {!pickup.issue ? (
                      <div className="report-actions">
                        <button 
                          onClick={() => handleReportIssue(pickup.id)}
                          className="report-button"
                        >
                          <FaExclamationTriangle /> Report Issue
                        </button>
                        <div className="voice-note-controls">
                          {!isRecording ? (
                            <button 
                              onClick={() => startRecording(pickup.id)} 
                              className="voice-button"
                            >
                              <FaMicrophone /> Record Note
                            </button>
                          ) : (
                            <button 
                              onClick={stopRecording} 
                              className="voice-button recording"
                            >
                              <FaStop /> Stop Recording
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="reported-issue">
                        <div className="issue-header">
                          <h5>Reported Issue</h5>
                          <span className="issue-time">{pickup.issueReportedAt}</span>
                        </div>
                        <p className="issue-description">{pickup.issue}</p>
                        {pickup.voiceNote && (
                          <audio controls src={pickup.voiceNote} className="audio-player" />
                        )}

                        {pickup.issueStatus === 'pending' && (
                          <div className="resolution-options">
                            <button 
                              onClick={() => handleMarkAsFixed(pickup.id)}
                              className="resolve-button"
                            >
                              <FaCheck /> Mark as Fixed
                            </button>
                            <button 
                              onClick={() => handleOpenReschedule(pickup)}
                              className="reschedule-button"
                            >
                              <FaCalendarAlt /> Reschedule
                            </button>
                          </div>
                        )}

                        {pickup.issueStatus && pickup.issueStatus !== 'pending' && (
                          <div className={`resolution-status ${pickup.issueStatus}`}>
                            {pickup.resolution}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="card-actions">
                    <button 
                      onClick={() => generateReceipt(pickup)}
                      className="action-button download"
                      disabled={!pickup.samples.some(s => s.status === 'collected')}
                    >
                      <FaDownload /> Receipt
                    </button>
                    <button 
                      onClick={() => sendReminderNotification(pickup)}
                      className="action-button reminder"
                    >
                      <FaBell /> Reminder
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Reschedule Modal */}
      {showRescheduleModal && (
        <div className="modal-overlay">
          <div className="reschedule-modal">
            <h3>Reschedule Pickup</h3>
            <p>Current schedule: {selectedPickup?.scheduledTime}</p>
            
            <div className="form-group">
              <label>New Date:</label>
              <input 
                type="date" 
                value={newScheduleDate}
                onChange={(e) => setNewScheduleDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            
            <div className="form-group">
              <label>New Time:</label>
              <input 
                type="time" 
                value={newScheduleTime}
                onChange={(e) => setNewScheduleTime(e.target.value)}
              />
            </div>
            
            <div className="modal-buttons">
              <button 
                onClick={() => setShowRescheduleModal(false)}
                className="cancel-button"
              >
                Cancel
              </button>
              <button 
                onClick={handleReschedule}
                className="confirm-button"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scanner Modal */}
      {showScanner && (
        <div className="modal-overlay">
          <div className="scanner-modal">
            <h3>Scan Sample Barcode</h3>
            <div id="scanner-container" style={{ width: '100%' }}></div>
            <button onClick={stopScanner} className="cancel-button">
              Cancel Scan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;