import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from "react-router-dom";
import SearchIcon from '@mui/icons-material/Search';
import '../assets/styles/style.css';
import 'sweetalert2/dist/sweetalert2.min.css';
import { DataGrid } from '@mui/x-data-grid';
import Swal from 'sweetalert2';
import { Box,Paper,MenuItem,Select} from '@mui/material';
import {
  Button,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "@material-tailwind/react";

const MrfUploadList1 = () => {
  const [userToken, setUserToken] = useState(() =>
    JSON.parse(localStorage.getItem('userInfo')) || {}
  );
  const [transfer, setTransfer] = useState(false);

  const [form, setForm] = useState({
    status: '',
    designation: '',
    emp_name: '',
    plant_code: '',
    total_requirement: '',
    availability: '',
    actual_requirement: '',
    department: '',
  });
  const [searchText, setSearchText] = useState('');
  const [filterPlant, setFilterPlant] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 5,
    page: 0,
  });
  // ✅ Fetch data
  const fetchData = async () => 
  {
    setLoading(true);
    try 
    {
      const response = await axios.get(
        'http://127.0.0.1:8000/api/manpower-upload-get',
        {
          headers: 
          {
            "Content-Type": "application/json",
             Accept: "application/json",
             Authorization: `Bearer ${userToken.token}`,
          },
        }
      );
      if (response.data && Array.isArray(response.data.data)) 
      {
         setData(response.data.data);
      }
    } 
    catch (error) 
    {
      console.error("Data fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (location.state?.refresh) 
    {
      fetchData();
    }
  }, [location]);

  useEffect(() => 
  {
    if (!userToken.token) 
    {
      navigate('/');
    }
  }, [navigate, userToken?.token]);

  // ✅ Search + Filter Logic
  const filteredData = data.filter((row) => 
  {
    const matchesSearch =
      Object.values(row).some((val) =>
        String(val).toLowerCase().includes(searchText.toLowerCase())
      );
    const  matchesPlant =  filterPlant      ? row.Plant_code     === filterPlant      : true;
    const  matchesDept  =  filterDepartment ? row.Designation     === filterDepartment : true;
    return matchesSearch && matchesPlant && matchesDept;
  });
  console.log(filteredData);

  // ✅ Open Modal for Edit
  const handleEditClick = (row) => 
  {
    setForm({
      status: '',
      designation: row.Designation || '',
      emp_name: row.Emp_Name || '',
      plant_code: row.Plant_code || '',
      total_requirement: row.Total_Requirement || '',
      availability: row.Availability || '',
      actual_requirement: row.Actual_Requirement || '',
      department: row.Department || '',
      mrf_id: row.mrf_id,
    });
    setTransfer(true);
  };

  // ✅ Update Record
  const handleModalSubmit = async () => 
  {
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/mrfUploadDataUpdate',
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept        : "application/json",
            Authorization : `Bearer ${userToken.token}`,
          },
          body: JSON.stringify({
            mrf_id:             form.mrf_id,
            Total_Requirement:  form.total_requirement,
            Designation:        form.designation,
            Emp_Name:           form.emp_name,
            Plant_code:         form.plant_code,
            Availability:       form.availability,
            Actual_Requirement: form.actual_requirement,
            Department:         form.department,
          }),
        }
      );

      const result = await response.json();
      if (result.status === 200) 
      {
        Swal.fire('Updated!', 'Manpower Upload details updated successfully.', 'success');
        fetchData();
        setTransfer(false);
      } 
      else 
      {
        Swal.fire('Error!', 'Failed to update data.', 'error');
      }
    } 
    catch (error) 
    {
      console.error('Error updating:', error);
      Swal.fire('Error!', 'Failed to update data.', 'error');
    }
  };

  // ✅ DataGrid Columns
  const columns = [
    { field: 'Plant_code',         headerName: 'Plant Code',         flex: 0.8, minWidth: 300 },
    { field: 'Designation',        headerName: 'Designation',        flex: 0.8, minWidth: 100 },
    { field: 'Total_Requirement',  headerName: 'Total Requirement',  flex: 0.8, minWidth: 50  },
    { field: 'Availability',       headerName: 'Available',          flex: 0.8, minWidth: 50  },
    { field: 'Actual_Requirement', headerName: 'Actual Requirement', flex: 0.8, minWidth: 50  },
    {
      field: 'created_at',
      headerName: 'Created At',
      flex: 0.8,
      minWidth: 50,
      valueFormatter: (params) => 
      {
        if (!params) return '';
        const date = new Date(params);
        return `${String(date.getDate()).padStart(2, '0')}/${String(
          date.getMonth() + 1
        ).padStart(2, '0')}/${date.getFullYear()}`;
      },
    },
    {
      field: 'action',
      headerName: 'Action',
      flex: 0.6,
      minWidth: 100,
      renderCell: (params) => (
        <button
          onClick={()=>handleEditClick(params.row)}
          className="px-2 py-0 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200">
          Edit
        </button>
      ),
    },
  ];

  // ✅ Unique filter values
  const uniquePlants = [...new Set(data.map((row) => row.Plant_code))];
  const uniqueDesignation = [...new Set(data.map((row) => row.Designation))];
  return (
    <div className="p-2 shadow-md rounded-lg bg-white border">
      {/* =================Modal================= */}
      <Dialog open={transfer} handler={setTransfer} size="md" className="rounded-2xl shadow-xl">
        <DialogHeader className="p-0 rounded-t-2xl overflow-hidden">
          <div className="relative w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 px-4 py-2">
            <h2 className="text-center text-base font-semibold text-white font-inter">
              {form.mrf_id ? `MRF Upload Record - (${form.plant_code})` : 'Loading...'}
            </h2>
            <button
              onClick={() => setTransfer(false)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-red-300 text-3xl font-bold leading-none focus:outline-none"
              aria-label="Close">
              &times;
            </button>
          </div>
        </DialogHeader>
        <DialogBody className="bg-slate-50 px-4 py-4">
          <div className="shadow-md border border-gray-200 rounded-lg p-4 bg-gradient-to-br from-blue-100 via-slate-50 to-indigo-100">
            <form className="space-y-4 text-sm text-gray-800">
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Employee Name</label>
                  <input type="text" value={form.emp_name || ''} readOnly className="w-full bg-gray-100 font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs" />
                </div>
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Plant Code</label>
                  <input type="text" value={form.plant_code || ''} readOnly className="w-full bg-gray-100 font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs" />
                </div>
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Designation</label>
                  <input type="text" value={form.designation || ''} readOnly className="w-full bg-gray-100 font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs" />
                </div>
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Total Requirement</label>
                  <input type="text" value={form.total_requirement || ''} onChange={(e) => setForm({ ...form, total_requirement: e.target.value })} className="w-full bg-white font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none" />
                </div>
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Availability</label>
                  <input type="text" value={form.availability || ''} readOnly className="w-full bg-gray-100 font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs" />
                </div>
                <div className="col-span-12 md:col-span-4">
                  <label className="block mb-1 font-bold text-blue-700 text-xs">Actual Requirement</label>
                  <input type="text" value={form.actual_requirement || ''} readOnly className="w-full bg-gray-100 font-medium border border-gray-300 rounded-md px-2 py-1.5 text-xs" />
                </div>
              </div>
            </form>
          </div>
        </DialogBody>
        <DialogFooter className="bg-gray-50 px-4 py-2 rounded-b-xl flex justify-end gap-3">
          <Button onClick={handleModalSubmit} className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-1.5 rounded-md font-medium">Submit</Button>
          <Button onClick={() => setTransfer(false)} className="bg-gray-200 hover:bg-gray-300 text-sm text-gray-800 px-4 py-1.5 rounded-md font-medium">Close</Button>
        </DialogFooter>
      </Dialog>
      {/* ================= Table Section ================= */}
      <Paper sx={{ 
  width: '100%', 
  padding: 3, 
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  borderRadius: '16px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
}}>
  {/* Search + Filters */}
  <Box sx={{ 
    mb: 3, 
    display: 'flex', 
    gap: 2, 
    alignItems: 'center',
    background: 'rgba(255,255,255,0.95)',
    padding: 2,
    borderRadius: '12px',
    backdropFilter: 'blur(10px)'
  }}>
    <Select
      value={filterPlant}
      onChange={(e) => setFilterPlant(e.target.value)}
      displayEmpty
      size="small"
      sx={{ 
        minWidth: 140,
        background: 'white',
        borderRadius: '8px',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: '#e0e7ff',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: '#667eea',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#667eea',
        }
      }}
    >
        <MenuItem value="">All Plants</MenuItem>
          {uniquePlants.map((plant) => (
        <MenuItem key={plant} value={plant}>{plant}</MenuItem>
      ))}
    </Select>
    <Select
      value={filterDepartment}
      onChange={(e) => setFilterDepartment(e.target.value)}
      displayEmpty
      size="small"
      sx={{ 
        minWidth: 170,
        background: 'white',
        borderRadius: '8px',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: '#e0e7ff',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: '#667eea',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#667eea',
        }
      }}>
      <MenuItem value="">Select Designation</MenuItem>
        {uniqueDesignation.map((desi) => (
           <MenuItem key={desi} value={desi}>{desi}</MenuItem>
      ))}
    </Select>
    {/* Reset Button */}
    <Button
      variant="contained"
      size="small"
      onClick={() => 
      {
        setFilterPlant("");
        setFilterDepartment("");
      }}
      sx={{ 
        textTransform: "none",
        background: 'linear-gradient(45deg, #ff6b6b, #ee5a24)',
        borderRadius: '8px',
        fontWeight: 'bold',
        boxShadow: '0 4px 15px rgba(238, 90, 36, 0.3)',
        '&:hover': {
          background: 'linear-gradient(45deg, #ee5a24, #c44569)',
          transform: 'translateY(-1px)',
          boxShadow: '0 6px 20px rgba(238, 90, 36, 0.4)',
        },
        transition: 'all 0.3s ease'
      }}
    >
      Reset Filters
    </Button>
  </Box>

  {/* DataGrid */}
  <Box sx={{ 
    width: '100%', 
    height: '100%', 
    borderRadius: '12px',
    background: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
  }}>
    <DataGrid
      rows={filteredData}
      columns={columns}
      getRowId={(row) => row.mrf_id}
      getRowClassName={(params) =>
        params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : 'odd-row'
      }
      paginationModel={paginationModel}
      onPaginationModelChange={setPaginationModel}
      pageSizeOptions={[5, 10, 20, 50]}
      autoHeight={false}
      rowHeight={40}
      columnHeaderHeight={45}
      sx={{
        width: '100%',
        height: '80%',
        border: 'none',
        '& .MuiDataGrid-columnHeaders': {
          background: 'linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)',
          color: '#0277bd',
          fontSize: '14px',
          fontWeight: 'bold',
        },
        '& .MuiDataGrid-columnHeaderTitle': {
          fontWeight: 'bold',
          color: '#0277bd',
        },
        '& .MuiDataGrid-row': {
          borderBottom: '1px solid #e0f7fa',
          '&:hover': {
            background: 'linear-gradient(90deg, #f0f9ff, #e0f7fa)',
            transform: 'scale(1.001)',
            boxShadow: '0 1px 4px rgba(77, 208, 225, 0.1)',
            transition: 'all 0.3s ease',
          },
        },
        '& .even-row': {
          background: 'linear-gradient(90deg, #fafafa, #f5f5f5)',
        },
        '& .odd-row': {
          background: 'linear-gradient(90deg, #ffffff, #fafafa)',
        },
        '& .MuiDataGrid-cell': {
          fontSize: '13px',
          color: '#37474f',
          fontWeight: '500',
          borderRight: '1px solid #e0f7fa',
        },
        '& .MuiDataGrid-footerContainer': {
          background: 'linear-gradient(135deg, #e8f5e8 0%, #c8e6c9 100%)',
          color: '#2e7d32',
        },
        '& .MuiTablePagination-root': {
          color: '#2e7d32',
        },
        '& .MuiTablePagination-selectIcon': {
          color: '#2e7d32',
        },
        '& .MuiIconButton-root': {
          color: '#2e7d32',
        },
        '& .MuiDataGrid-selectedRowCount': {
          color: '#2e7d32',
        },
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    />
  </Box>
</Paper>
    </div>
  );
};

export default MrfUploadList1;
