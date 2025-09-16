import React, { useState, useMemo, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from "react-router-dom";
import Swal from 'sweetalert2';
import { DataGrid } from '@mui/x-data-grid';
import { Box, Paper, Modal, IconButton, Typography, Button, CircularProgress } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import 'sweetalert2/dist/sweetalert2.min.css';
import { TextField, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { Doughnut } from 'react-chartjs-2';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { FaCheckCircle, FaExclamationCircle, FaTimesCircle, FaChartPie } from 'react-icons/fa';
import { Chart as ChartJS, ArcElement, Tooltip as ChartTooltip, Legend as ChartLegend, } from 'chart.js';
import DataFlow from '../DataFlow/DataFlow.jsx';
import ManPowerView from '../Manpower_component/ManPowerView.jsx';


ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

const Participant = () => {
  const [searchText, setSearchText] = useState('');
  const [data, setData] = useState([]);
  const [manpowerOpen,setManPowerOpen]=useState('');
  const [processCaseId,setProcessAndCaseIdData]=useState('');
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [paginationModel, setPaginationModel] = useState({ pageSize: 5, page: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRowData, setSelectedRowData] = useState(null);
  const [flowData, setFlowData] = useState(null);
  const [flowLoading, setFlowLoading] = useState(false);
  const [userToken] = useState(() => JSON.parse(localStorage.getItem('userInfo')) || {});
  // Keep backend connection from first code
  useEffect(() => {
    const fetchData = async () => 
    {
      try 
      {
        const response = await axios.get('http://127.0.0.1:8000/api/participants',
        {
          headers: 
          {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${userToken.token}`
          }
        });
        const data = response.data.participantData;
        setData(Array.isArray(data) ? data : []);
      } 
      catch (error) 
      {
        console.error("Error fetching participant data:", error);
      } 
      finally 
      {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => 
  {
    if (!userToken.token) navigate('/');
  }, [navigate, userToken?.token]);

  const handleSearch = (e) => 
  {
    setSearchText(e.target.value);
    setPaginationModel(prev => ({ ...prev, page: 0 }));
  };
  // Fetch flow data based on case ID
  const fetchFlowData = async (caseId,processname,type) => 
  {
    if(processname == "Manpower")
    {
      setProcessAndCaseIdData({ processname, caseId ,type});
      setManPowerOpen(true);
      setModalOpen(false);
    }
     setFlowLoading(true);
    try 
    {
      const response = await axios.get(`http://127.0.0.1:8000/api/stationary/${caseId}/${processname}`, 
      {
        headers: 
        {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${userToken.token}`
        }
      });
      setFlowData(response.data);
    }
     catch (error) 
    {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to fetch case flow data',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    } 
    finally 
    {
      setFlowLoading(false);
    }
  };
  // Handle modal open
  const handleOpenModal = async (rowData,type) => 
  {
    setSelectedRowData(rowData);
    if(rowData.PROCESSNAME == "Stationary")
    {
       setModalOpen(true);
       setManPowerOpen(false);
    }
    else
    {
       setModalOpen(false);
       setManPowerOpen(true);
    }
    // Fetch flow data when modal opens
    if (rowData.CASEID) 
    {
      await fetchFlowData(rowData.CASEID,rowData.PROCESSNAME,type);
    }
  };
  // Handle modal close
  const handleCloseModal = () => 
  {
    setModalOpen(false);
    setSelectedRowData(null);
    setFlowData(null);
    setManPowerOpen(false);
  };
  // Filter data based on search text
  const filteredData = useMemo(() => 
  {
    if (!searchText) return data;
    return data.filter(row => 
    {
      const search = searchText.toLowerCase();
      return (
        (row.CASEID         && row.CASEID.toLowerCase().includes(search)) ||
        (row.PROCESSNAME    && row.PROCESSNAME.toLowerCase().includes(search)) ||
        (row.RAISER         && row.RAISER.toLowerCase().includes(search)) ||
        (row.raiser_date    && row.raiser_date.toLowerCase().includes(search)) ||
        (row.CURRENT_USER   && row.CURRENT_USER.toLowerCase().includes(search)) ||
        (row.ACTION_STATUS  && row.ACTION_STATUS.toLowerCase().includes(search))
      );
    });
  }, [data, searchText]);
  //Calculate Counts based on actual data - FIXED TO_DO handling
  const statusCounts = useMemo(() => 
  {
    const counts = 
    {
      total    : filteredData.length,
      completed: 0,
      pending  : 0,
      rejected : 0
    };
   filteredData.forEach(row => 
   {
      const status = row.ACTION_STATUS?.toLowerCase();
      if (status === 'completed') 
      {
        counts.completed++;
      } 
      else if (status === 'pending' || status === 'to_do') 
      { 
        counts.pending++;
      } 
      else if (status === 'rejected') 
      {
        counts.rejected++;
      }
    });
    return counts;
  }, [filteredData]);

  const donutData = 
{
    labels: ['Completed', 'Pending'],
    datasets:[
      {
        data: [statusCounts.completed, statusCounts.pending],
        backgroundColor: ['#67AE6E', '#F5C45E'],
        hoverBackgroundColor: ['#328E6E', '#E78B48'],
      },
    ],
  };
  const donutOptions = 
 {
    plugins: {
      legend: {
        labels: {
          font: {
            size: 10, // Adjust the font size for legend labels
          },
        },
      },
      tooltip: {
        titleFont: { size: 10 },
        bodyFont:  { size: 10 },
      },
      // Modify the labels inside the donut chart
      datalabels: 
    {
        color: 'white', // You can set this to the color you want
        font: {
          size: 12,  // Reduced font size inside the donut
          weight: 'bold',
        },
        formatter: (value, context) => 
        {
          const label = context.chart.data.labels[context.dataIndex];
          return `${label}: ${value}`; // Show count with label
        },
      },
    },
    maintainAspectRatio: false, // optional for tighter fit
  };
  const stackedBarData = 
  [
    { name: 'Data', completed: statusCounts.completed, pending: statusCounts.pending },
  ];
  // DataGrid columns with improved styling - FIXED TO_DO display and added Details column
  const columns = 
  [
      {
        field: 'SNO',
        headerName: 'S.NO',
        flex: 0.5,
        minWidth: 80,
        sortable: false,
        filterable: false,
        renderCell: (params) => params.api.getAllRowIds().indexOf(params.id) + 1,
      },{
      field: 'details',
      headerName: 'Details',
      flex: 0.8,
      minWidth: 300,
      sortable: false,
      filterable: false,
      renderCell: (params) => {
        return (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {/* Open Button */}
            <Button
              variant="contained"
              size="small"
              onClick={() => handleOpenModal(params.row, "view1")}
              sx={{
                backgroundColor: '#8e7ad5',
                color: 'white',
                fontSize: '11px',
                padding: '4px 12px',
                cursor: 'pointer',
                '&:hover': 
                {
                  backgroundColor: '#7c68c3',
                }
              }}
            >
          view
        </Button>
        {/* View Button */}
        <Button
          variant="outlined"
          size="small"
          onClick={() => handleOpenModal(params.row,"view")}
           sx={{
            backgroundColor: '#8e7ad5',
            color: 'white',
            fontSize: '11px',
            padding: '4px 12px',
            cursor: 'pointer',
            '&:hover': 
            {
              backgroundColor: '#7c68c3',
            }
          }}>
          open
        </Button>
      </Box>
    );
  },
}
,
    { field: 'CASEID',      headerName: 'CASE ID', flex: 1, minWidth: 120 },
    { field: 'PROCESSNAME', headerName: 'PROCESS', flex: 1, minWidth: 120 },
    { field: 'RAISER',      headerName: 'RAISER',  flex: 1, minWidth: 120 },
    {
      field: 'RAISER_DATE',
      headerName: 'RAISER DATE',
      flex: 1,
      minWidth: 120,
      renderCell: (params) =>
      {
        if (params.value) 
        {
          // Format the date to show only date part (YYYY-MM-DD)
          const date = new Date(params.value);
          return date.toLocaleDateString('en-GB');
        }
        return '';
      }
    },
    {
      field: 'RECEIVED_DATE',
      headerName: 'RECEIVED DATE',
      flex: 1,
      minWidth: 120,
      renderCell: (params) => {
        if (params.value) {
          const date = new Date(params.value);
          return date.toLocaleDateString('en-GB');
        }
        return '';
      }
    },
    { field: 'CURRENT_USER', headerName: 'CURRENT USER'  , flex: 1.2, minWidth: 140 },
    { field: 'TASK_COUNT'  , headerName: 'TASK COUNT'    , flex: 1.2, minWidth: 140 },
    {
      field: 'ACTION_STATUS',
      headerName: 'ACTION STATUS',
      flex: 1.2,
      minWidth: 140,
      renderCell: (params) => 
      {
        let color = '';
        const status = params.value?.toLowerCase();
        if (status === 'pending' || status === 'to_do') color = '#facc15'; // Yellow - Fixed case
        else if (status === 'completed') color = '#22c55e'; // Green
        else if (status === 'reject') color = '#ef4444'; // Red
        return (
          <span style={{ color,fontWeight:'bold'}}>
            {params.value}
          </span>
        );
      }
    },
  ];
  // Function to get status color
  const getStatusColor = (status) => 
  {
    const statusLower = status?.toLowerCase();
    if (statusLower === 'completed') return '#22c55e';
    if (statusLower === 'pending' || statusLower === 'to_do') return '#facc15';
    if (statusLower === 'reject') return '#ef4444';
    if (statusLower === 'approved' || statusLower === 'approve') return '#22c55e';
    return 'inherit';
  };
  // Updated renderFlowData function with reduced height/width and removed headings
  const renderFlowData = () => 
  {
    if (flowLoading) 
    {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '150px' }}>
          <CircularProgress/>
          <Typography sx={{ ml:2 }}>Loading flow data...</Typography>
        </Box>
      );
    }
    if (!flowData || !flowData.data) 
    {
      return (
        <Typography variant="body1" sx={{ textAlign: 'center', py: 3 }}>
          No flow data available
        </Typography>
      );
    }
    const data = flowData.data;
    // Helper function to filter items by approval level
    const getItemsForLevel = (level) => 
    {
      if (!data.stationary_items) return {approved: [],rejected: [] };
      return {
        approved: data.stationary_items.filter(item => 
        {
          const subStatus        = item.sub_status?.toLowerCase();
          const storesheadStatus = item.storeshead_status?.toLowerCase();
          if (level === 'hod') 
          {
            // HOD level: show items that HOD approved (and weren't rejected by stores)
              return (subStatus === 'approved' || subStatus === 'approve') &&
              (!storesheadStatus || storesheadStatus === 'approved' || storesheadStatus === 'approve');
          } 
          else if (level === 'stores') 
          {
            // Stores level: show items that stores approved (regardless of HOD status)
            return storesheadStatus === 'approved' || storesheadStatus === 'approve';
          }
          return [];
        }),
        rejected: data.stationary_items.filter(item => 
        {
          const subStatus        = item.sub_status?.toLowerCase();
          const storesheadStatus = item.storeshead_status?.toLowerCase();
          if (level === 'hod') 
          {
            // HOD level: show items that HOD rejected
            return subStatus === 'rejected' || subStatus === 'reject';
          } 
          else if (level === 'stores') 
          {
            // Stores level: show items that stores rejected (even if HOD approved)
            return storesheadStatus === 'rejected' || storesheadStatus === 'reject';
          }
          return [];
        })
      };
    };
    const renderApprovalStep = (name, task, status, approvalDate, levelItems) => (
      <Box sx={{
        border: '1px solid #ccc',
        borderRadius: '6px',
        p: 1,
        mb: 0.5,
        backgroundColor: '#c6ddf1',
        width: '100%'}}>
        <Box sx={{ display: 'flex', gap: 1, minHeight: '100px' }}> {/* Reduced gap from 1.5 to 1 */}
          {/* Left Box - Approval Details - Reduced flex */}
          <Box sx={{
            flex: 0.6, // Reduced from 0.8 to 0.6
            border: '1px solid #ddd',
            borderRadius: '4px',
            p: 1, // Reduced from 1.5 to 1
            backgroundColor: 'white'
          }}>
            <Typography variant="body2" fontWeight="bold" sx={{ mb: 0.5, fontSize: '11px' }}> {/* Reduced font size */}
              {name} {task ? `- ${task}` : ''}
            </Typography>
            <Typography variant="body2" fontWeight="bold" sx={{
              mb: 0.5,
              color: getStatusColor(status),
              fontSize: '10px' // Reduced from 12px
            }}>
              Status: {status}
            </Typography>
            {approvalDate && (
              <Typography variant="body2" sx={{ color: 'BLACK', fontSize: '9px' }}> {/* Reduced from 11px */}
                Date: {new Date(approvalDate).toLocaleDateString()}
              </Typography>
            )}
          </Box>
          {/* Right Box - Items - Reduced flex */}
          <Box sx={{
            flex: 1, // Reduced from 1.2 to 1
            border: '1px solid #ddd',
            borderRadius: '4px',
            p: 0.8, // Reduced from 1 to 0.8
            backgroundColor: 'white',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Table Header */}
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 35px 50px', // Reduced column widths
              gap: '2px',
              mb: 1,
              borderBottom: '1px solid #ddd',
              pb: 0.5
            }}>
              <Typography variant="body2" fontWeight="bold" sx={{ fontSize: '9px', color: '#333' }}> {/* Reduced from 10px */}
                Item
              </Typography>
              <Typography variant="body2" fontWeight="bold" sx={{ fontSize: '9px', color: '#333', textAlign: 'center' }}>
                Qty
              </Typography>
              <Typography variant="body2" fontWeight="bold" sx={{ fontSize: '9px', color: '#333', textAlign: 'center' }}>
                Status
              </Typography>
            </Box>
            {/* Table Rows */}
            <Box sx={{
              maxHeight: '60px',
              overflowY: 'auto',
              '&::-webkit-scrollbar': {
                width: '4px', // Reduced from 6px
              },
              '&::-webkit-scrollbar-track': {
                backgroundColor: '#f1f1f1',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: '#888',
                borderRadius: '4px',
                '&:hover': {
                  backgroundColor: '#555',
                }
              }
            }}>
              {/* Approved Items */}
              {levelItems.approved.map((item, index) => (
                <Box key={`approved-${index}`} sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 35px 50px', // Reduced column widths to match header
                  gap: '2px',
                  py: 0.3,
                  borderBottom: '1px solid #f0f0f0',
                  '&:last-child': { borderBottom: 'none' }
                }}>
                  <Typography variant="body2" sx={{
                    fontSize: '8px', // Reduced from 9px
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {item.stationary}
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '8px', textAlign: 'center' }}>
                    {item.approved_quantity ?? item.Quantity ?? item.quantity}
                  </Typography>
                  <Box sx={{
                    backgroundColor: '#22c55e',
                    color: 'white',
                    fontSize: '7px', // Reduced from 8px
                    padding: '1px 2px', // Reduced padding
                    borderRadius: '3px',
                    textAlign: 'center',
                    fontWeight: 'bold'
                  }}>
                    APPROVED
                  </Box>
                </Box>
              ))}
              {/* Rejected Items */}
              {levelItems.rejected.map((item,index) => (
                <Box key={`rejected-${index}`} sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 35px 50px', // Reduced column widths
                  gap: '2px',
                  py: 0.3,
                  borderBottom: '1px solid #f0f0f0',
                  '&:last-child': { borderBottom: 'none' }
                }}>
                  <Typography variant="body2" sx={{
                    fontSize: '8px', // Reduced from 9px
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {item.stationary}
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '8px', textAlign: 'center' }}>
                    {item.Quantity ?? item.quantity}
                  </Typography>
                  <Box sx={{
                    backgroundColor: '#ef4444',
                    color: 'white',
                    fontSize: '7px', // Reduced from 8px
                    padding: '1px 2px', // Reduced padding
                    borderRadius: '3px',
                    textAlign: 'center',
                    fontWeight: 'bold'
                  }}>
                    REJECTED
                  </Box>
                </Box>
              ))}

              {/* If no items in either category */}
              {levelItems.approved.length === 0 && levelItems.rejected.length === 0 && (
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: '40px'
                }}>
                  <Typography variant="body2" 
                    sx={{
                         color: 'gray',
                         fontStyle: 'italic',
                         fontSize: '8px', // Reduced from 9px
                         textAlign: 'center'
                      }}>
                    No items processed
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    );
    return (
      <Box sx={{display: 'flex',flexDirection: 'column', gap: 0.5 }}>
        {/* Raiser Information */}
        {data.name && (
          <Box sx={{
            border: '1px solid #ccc',
            borderRadius: '6px',
            p: 1, // Reduced from 1.5 to 1
            backgroundColor: '#c6ddf1',
            textAlign: 'center'
          }}>
            <Typography variant="body2" fontWeight="bold" sx={{ color: '#1976d2', mb: 0.5 }}>
              Request Raised By: {data.name}
            </Typography>
            {data.raiser_date && (
              <Typography variant="body2" sx={{ color: 'black', fontSize: '11px' }}>
                Date: {new Date(data.raiser_date).toLocaleDateString()}
              </Typography>
            )}
          </Box>
        )}
        {/* Down Arrow */}
        <Typography sx={{ fontSize: 20, textAlign: 'center', color: '#1976d2', my: 0.2 }}>
          ↓
        </Typography>
        {/* HOD Approval Step */}
        {data.hod_name && renderApprovalStep(
          data.hod_name,
          'HOD',
          data.hod_status || 'Pending',
          data.hod_aprvl_date,
          getItemsForLevel('hod')
        )}

        {/* Down Arrow */}
        {data.stores_name && (
          <Typography sx={{ fontSize: 20, textAlign: 'center', color: '#1976d2', my: 0.2 }}>
            ↓
          </Typography>
        )}

        {/* Stores Approval Step */}
        {data.stores_name && renderApprovalStep(
          data.stores_name,
          'Store',
          data.stores_status || 'Pending',
          data.stores_aprvl_date,
          getItemsForLevel('stores')
        )}

        {/* Current Status */}
        {(data.current_user || data.current_status) && (
          <>
            <Typography sx={{ fontSize: 20, textAlign: 'center', color: '#1976d2', my: 0.2 }}>
              ↓
            </Typography>
            <Box sx={{
              border: '1px solid #ccc',
              borderRadius: '6px',
              p: 1.5,
              backgroundColor: '#c6ddf1',
              textAlign: 'center'
            }}>
              {data.current_user && (
                <Typography variant="body2" fontWeight="bold">
                  Current User: {data.current_user} {data.current_task ? `- ${data.current_task}` : ''}
                </Typography>
              )}
              {data.current_status && (
                <Typography variant="body2" fontWeight="bold" sx={{
                  mt: 0.5,
                  color: getStatusColor(data.current_status),
                  fontSize: '12px'
                }}>
                  Status: {data.current_status === "Approve" ? "Completed" :
                    data.current_status?.toLowerCase() === "reject" || data.current_status?.toLowerCase() === "rejected" ? "Closed" :
                    data.current_status}
                </Typography>
              )}
            </Box>
          </>
        )}
      </Box>
    );
  };
  // Modal styles - reduced size and single scroll
  const modalStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '55%', // Changed from '50%' to '55%'
    maxWidth: 500, // Changed from 400 to 500
    bgcolor: 'background.paper',
    border: '2px solid #000',
    borderRadius: '8px',
    boxShadow: 24,
    p: 1,
    maxHeight: '70vh',
    overflow: 'auto'
  };
  return (
    <>
      {/* Dashboard tiles section */}
      <div
        style={{
          height: '180px',
          width: '100%',
          backgroundColor: 'white',
          borderBottom: '10px solid #ddd',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          padding: '0 16px',
          boxSizing: 'border-box',
          gap: '10px',
          border: '1px solid gray',
          borderRadius: '8px',
          marginBottom: '16px',
        }}
      >
        {[...Array(7)].map((_, index) => {
          const tileStyle = {
            flex: '1 1 11.28%',
            minWidth: '100px',
            height: '150px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '14px',
            padding: '10px',
            boxSizing: 'border-box',
            color: 'white',
            border: '1px solid #ccc',
            borderRadius: '12px',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            cursor: 'pointer',
            backgroundColor: '#ffffff', // default white
            ...(index === 3 && { backgroundColor: '#87CEEB' }), // Total - sky blue
            ...(index === 4 && { backgroundColor: '#22c55e' }), // Completed - green
            ...(index === 5 && { backgroundColor: '#facc15', color: 'black' }), // Pending - yellow
            ...(index === 6 && { backgroundColor: '#ef4444' }), // Rejected - red
          };
          return (
            <div
              key={index}
              className="tile"
              style={tileStyle}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.03)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {index === 0 ? (
                <Doughnut data={donutData} options={donutOptions}/>
              ) : index === 1 ? (
                <div
                  style={{
                    display       : 'flex',
                    flexDirection : 'column',
                    justifyContent: 'space-between',
                    height        : '100%',
                    width         : '100%',
                  }}
                >
                  <div style={{ backgroundColor: '#C68EFD', padding: '8px', border: '1px solid #ccc', color: '#000', fontSize: '10px', fontWeight: 'bold' }}>
                    TOTAL:{statusCounts.total}
                  </div>
                  <div style={{ backgroundColor: '#A0C878', padding: '8px', border: '1px solid #ccc', color: '#000', fontSize: '10px', fontWeight: 'bold' }}>
                    COMPLETED:{statusCounts.completed}
                  </div>
                  <div style={{ backgroundColor: '#FFF085', padding: '8px', border: '1px solid #ccc', color: '#000', fontSize: '10px', fontWeight: 'bold' }}>
                    PENDING:{statusCounts.pending}
                  </div>
                </div>
              ) : index === 2 ? (
                <BarChart width={50} height={150} data={stackedBarData}>
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="completed" stackId="a" fill="#22c55e" />
                  <Bar dataKey="pending" stackId="a" fill="#facc15" />
                </BarChart>
              ) : index === 3 ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  justifyContent: 'flex-start',
                  marginTop: '10px'
                }}>
                  <FaChartPie size={30}/>
                  <div>
                    <span style={{fontWeight:'bold'}}>Total</span>
                    <div style={{
                      backgroundColor: 'white',
                      color: 'black',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '14px',
                      marginTop: '4px',
                      width: '40px'
                    }}>
                      {statusCounts.total}
                    </div>
                  </div>
                </div>
              ) : index === 4 ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  justifyContent: 'flex-start',
                  marginTop: '10px'
                }}>
                  <FaCheckCircle size={30} />
                  <div>
                    <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Completed</span>
                    <div style={{
                      backgroundColor: 'white',
                      color: 'black',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      marginTop: '4px',
                      width: '40px'
                    }}>
                      {statusCounts.completed}
                    </div>
                  </div>
                </div>
              ) : index === 5 ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  justifyContent: 'flex-start',
                  color: 'white',
                  marginTop: '10px'
                }}>
                  <FaExclamationCircle size={30} />
                  <div>
                    <span style={{ fontWeight: 'bold' }}>Pending</span>
                    <div style={{
                      backgroundColor: 'white',
                      color: 'black',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '14px',
                      marginTop: '4px',
                      width: '40px'
                    }}>
                      {statusCounts.pending}
                    </div>
                  </div>
                </div>
              ) : index === 6 ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  justifyContent: 'flex-start',
                  marginTop: '10px'
                }}>
                  <FaTimesCircle size={30} />
                  <div>
                    <span style={{ fontWeight: 'bold' }}>Rejected</span>
                    <div style={{
                      backgroundColor: 'white',
                      color: 'black',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '14px',
                      marginTop: '4px',
                      width: '40px'
                    }}>
                      {statusCounts.rejected}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* DataGrid section with improved styling */}
      <Paper sx={{
        width: '100%',
        padding: 2,
        border: '1px solid gray',
        borderRadius: '8px',
      }}>
        {/* Search bar */}
        <Box sx={{ mb: 2, width: '70%' }}>
          <TextField
            variant="outlined"
            size="small"
            placeholder="Search..."
            value={searchText}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#8e7ad5' }} />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <Box sx={{
          width: '100%',
          height: '100%',
          borderRadius: '10px',
        }}>
          <DataGrid
            rows = {filteredData}
            columns = {columns}
            getRowId={(row) => row.SNO}
            getRowClassName={(params) =>
              params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : ''
            }
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            pageSizeOptions={[5, 10, 20]}
            autoHeight={false}
            rowHeight={30}
            columnHeaderHeight={30}
            sx={{
              width: '100%',
              height: '80%',
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#CDC1FF',
              },
              '& .MuiDataGrid-columnHeader': {
                backgroundColor: '#CDC1FF',
                fontWeight: 'bold',
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 'bold',
                color: '#000',
              },
              '& .MuiDataGrid-row:hover': {
                backgroundColor: '#f0f9ff',
              },
              '& .even-row': {
                backgroundColor: '#F2F2F2',
              },
              fontSize: '13px',
              color: 'black',
            }}
          />
        </Box>
      </Paper>

      {/* Modal for displaying row details with dynamic flow data */}
      <Modal
        open={modalOpen}
        onClose={handleCloseModal}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description">
        <Box
          sx={{
            ...modalStyle,
            maxHeight: '80vh',
            overflowY: 'auto',
            position: 'relative',
          }}
        >
          {/* Title Header */}
            <Typography
            id="modal-modal-title"
            variant="h6"
            component="h2"
            sx={{
              mb: 1,
              textAlign: 'center',
              fontWeight: 'bold',
              backgroundImage: 'linear-gradient(90deg, rgb(131, 223, 239), rgb(223, 128, 217))',
              color: 'white',
              padding: '6px',
              borderRadius: '6px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontSize: '14px',
              position: 'relative', // Add this
            }}>
            Case ID: {selectedRowData?.CASEID} | Process: {selectedRowData?.PROCESSNAME}
            {/* Close Button moved inside header */}
            <IconButton
              aria-label="close"
              onClick={handleCloseModal}
              sx={{
                position: 'absolute',
                top: '50%',
                right: '8px',
                transform: 'translateY(-50%)',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                borderRadius: '50%',
                color: 'white',
                padding: '4px',
                '&:hover': 
                {
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                }
              }}
            >
            <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
            </Typography>
          {/* Dynamic flow data */}
          {renderFlowData()}
        </Box>
      </Modal>
{
  processCaseId.type === "view" ?
  (
     <Modal open={manpowerOpen} onClose={handleCloseModal}>
  <Box
    sx={{
      ...modalStyle,
      maxHeight: "100vh",
      overflowY: "auto",
      position: "relative",
    }}
  >
    <>
      {/* Sticky Header */}
      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <Typography
          id="modal-modal-title"
          variant="h6"
          component="h2"
          sx={{
            mb: 1,
            textAlign: "center",
            fontWeight: "bold",
            backgroundImage:
              "linear-gradient(90deg, rgb(131, 223, 239), rgb(223, 128, 217))",
            color: "white",
            padding: "6px",
            borderRadius: "6px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontSize: "14px",
            position: "relative",
          }}
        >
          Case ID: {selectedRowData?.CASEID} | Process:{" "}
          {selectedRowData?.PROCESSNAME}
          <IconButton
            aria-label="close"
            onClick={handleCloseModal}
            sx={{
              position: "absolute",
              top: "50%",
              right: "8px",
              transform: "translateY(-50%)",
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              borderRadius: "50%",
              color: "white",
              padding: "4px",
              "&:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.3)",
              },
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Typography>
      </Box>

      {/* Content Scrolls */}
      <DataFlow
        processname={processCaseId.processname ?? ""}
        caseId={processCaseId.caseId ?? ""}
        mode={processCaseId.type ?? ""}
      />
    </>
  </Box>
</Modal>

  ):(
 <Modal open={manpowerOpen} onClose={handleCloseModal}>
  <Box
    sx={{
      ...modalStyle,
      maxHeight: "80vh",
      overflowY: "auto",
      maxWidth: "100vw",
      position: "relative",
      padding: 2, // add some padding so close button doesn't overlap content edges
    }}
  >
    {/* Close Button */}
    <IconButton
        aria-label="close"
        onClick={handleCloseModal}
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          backgroundColor: 'rgba(0, 0, 0, 0.2)', // semi-transparent black
          color: 'white',
          '&:hover': {
            backgroundColor: 'rgba(0, 0, 0, 0.4)', // darker on hover
          },
          borderRadius: '50%',
          padding: '4px',
          zIndex: 10,
        }}>
        <CloseIcon />
      </IconButton>
    {/* FORM MODE — Call your form component directly */}
    <div style={{ width: '100%' }}>
      <ManPowerView caseId={processCaseId.caseId ?? ""} />
    </div>
    </Box>
  </Modal>
        )
      }
    </>
  );
};

export default Participant;