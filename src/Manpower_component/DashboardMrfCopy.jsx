import React, { useEffect,useState ,Fragment } from "react";
import { DataGrid } from "@mui/x-data-grid";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import {BarChart,Bar,XAxis,YAxis,CartesianGrid,Tooltip, Legend, ResponsiveContainer} from "recharts";
import {Box,Paper,Typography,Button} from '@mui/material';
import {Dialog,DialogHeader,DialogBody,DialogFooter} from "@material-tailwind/react";
import axios  from 'axios';


const columns = [
    { field: "PLANT", headerName: "Plant", flex: 3, minWidth: 230 }, // bigger
    { field: "RaiserCount", headerName: "RaiserCount", flex: 1, minWidth: 80 },
    { field: "Pending", headerName: "Pending", flex: 1, minWidth: 80 },
    { field: "Joined", headerName: "Joined", flex: 1, minWidth: 60 },
    { field: "Transferred", headerName: "Transferred", flex: 1, minWidth: 80 },
    {
      field: "Reverted",
      headerName: "Reverted",
      description: "This column has a value getter and is not sortable.",
      sortable: false,
      flex: 1,
      minWidth: 80,
     },
    { field: "WIP", headerName: "WIP", flex: 1, minWidth: 60 },
];
export default function DashboardMrf() 
{
  const [userToken, setToken] = useState(() => 
  {
    const stored = localStorage.getItem("userInfo");
    return stored ? JSON.parse(stored) : null;
  });
  const [open,setOpen] = useState(false);
  const [data, setData] = useState([]);
  const [rows,setRows]=useState([]);
  const [rows1,setRows1]=useState([]);
  const [rows2,setRows2]=useState([]);
  const [rows3,setRows3]=useState([]);
  // 🔹 Filter states
  const [plant, setPlant] = useState("");
  const [designation, setDesignation] = useState("");
  const [plant1, setPlant1] = useState("");
  const [designation1, setDesignation1] = useState("");
  const [year1,setYear1]=useState("");
  
  const fetchData = async (plant, WIPStatus) => 
  {
  try 
  {
    const response = await axios.get(
      "http://127.0.0.1:8000/api/hr_requisition_list",
      {
        headers: 
        {
           "Content-Type": "application/json",
           Accept: "application/json",
           Authorization: `Bearer ${userToken?.token}`,
        },
      }
    );
    const responseData = response.data.data || [];
    // ✅ Filtering
    const filteredData = responseData.filter((row) => 
    {
      let plantMatch  = true;
      let statusMatch = true;
      if (plant) 
      {
        plantMatch = row.PLANT === plant;
      }
      if (WIPStatus) 
      {
        statusMatch = row.STATUS === WIPStatus;
      }
      return plantMatch && statusMatch;
    });
    // ✅ Just set rows here (no modal logic)
    setRows(filteredData);
  } 
  catch (error) 
  {
    console.error("Error fetching data:", error);
  }
};
// 🔹 Fetch data function
const fetchData3 = async (plant1 = "", designation1 = "",year1="") => {
  setLoading(true);
  try {
    const response = await axios.get("http://localhost:8000/api/filterOverallCount", {
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${userToken?.token}`
      },
      params: {   // ✅ send filters (empty at first)
        plant_code: plant1,
        designation: designation1,
        year:year1
      }
    });

    if (response.data.success) {
      setRows3(response.data.data);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
  } finally {
    setLoading(false);
  }
};

// 🔹 Fetch initially (no filters)
useEffect(() => {
  fetchData3();  // ✅ empty means overall data
}, []);

const resetFilters = () => {
     setPlant1("");
     setYear1("");
     setDesignation1("");
     fetchData3(); 
  };

  useEffect(() => 
  {
    async function statusCountData() {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/overallMrfStatusCount", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${userToken?.token}`,
          },
        });
        const responseData = await response.json();
        setData(responseData);
      } catch (err) {
        console.error("Error In Fetching StatusCount Data", err);
      }
    }
    if (userToken) {
      statusCountData();
      fetchData(null,null);
    }
     
  }, [userToken]);
//----------------------------Modal For the WIP Status Process------------------
  const handleCellClick = (params) => {
  if (params.field === "WIP") {
    fetchData(params.id, params.field).then(() => {
      // ✅ Now open modal only after filtered data is ready
      setOpen(true);
      setSelectedRow(params.row);
    });
  }
};
// Hardcoded statuses
const STATUS_LIST = ['Transferred', 'Reverted', 'Joined', 'WIP'];
// Generate chartData safely
const chartData = (STATUS_LIST || []).map(status => {
  const row = { status };
  // Only loop if data.PlantWiseStatusCount exists
  (data?.PlantWiseStatusCount || []).forEach(plant => {
    row[plant.PLANT] = plant[status] || 0;
  });
  return row;
});
//new table Code here ---
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null); // Track expanded row
  const [expandedRow1, setExpandedRow1] = useState(null); // Track expanded row

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const handleRowToggle = (plant) => 
  {
    setExpandedRow1(expandedRow1 === plant ? null : plant);
  };

  useEffect(() => {
    //console.log(userToken.token);
    const fetchData = async () => {
        try 
        {
          const response = await fetch("http://127.0.0.1:8000/api/agingAnalaysisAprvls", 
          {
            method: "GET", 
            headers: 
            {
              "Content-Type": "application/json", // tells server we're sending JSON
              "Accept": "application/json",       // tells server we expect JSON back
              "Authorization": `Bearer ${userToken?.token}`, // replace with your token if needed
            },
          });
          const result = await response.json();         
          setRows1(result.data || []);
        } catch (err) {
          console.err("Error In Fetching Data");
        } 
      };
     const fetchData1 = async () => 
      {
        try 
        {
          const response = await fetch("http://127.0.0.1:8000/api/agingHRAnalaysis", 
          {
            method: "GET", 
            headers: 
            {
              "Content-Type": "application/json", // tells server we're sending JSON
              "Accept": "application/json",       // tells server we expect JSON back
              "Authorization": `Bearer ${userToken?.token}`, // replace with your token if needed
            },
          });
          const result = await response.json();         
          setRows2(result.data || []);
        }
         catch (err) 
        {
          console.err("Error In Fetching Data");
        } 
      };
      if(userToken.token)
      {
        fetchData1();
        fetchData();
      }
  }, []);
  const paginationModel = { page: 0, pageSize: 5 };
  return (
<>
{/*********************Modal Of the WIP Details***********************************/}
<Dialog open={open} handler={setOpen} size="lg" className="rounded-2xl shadow-xl">
 <DialogHeader className="p-0 rounded-t-2xl overflow-hidden">
      <div className="relative w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 px-4 py-2 flex items-center justify-between">
        {/* Title */}
        <h3 className="text-lg font-semibold text-white font-inter">
          {`MRF WIP Status - ${rows[0]?.PLANT||""}`}
        </h3>
        {/* Close Button */}
        <button
            onClick={() => 
            {
              setOpen(false);
            }}
          className="text-white hover:text-red-200 text-3xl font-bold leading-none focus:outline-none"
        >
          &times;
        </button>
      </div>
    </DialogHeader>

<DialogBody className="p-0 bg-slate-50 text-gray-800 my-0 mx-3">
  <div className="shadow-lg border border-gray-300 overflow-hidden rounded-lg">
    <div className="overflow-auto max-h-[400px]">
     <table className="min-w-[1200px] table-auto text-sm border-collapse font-inter">
      <thead className="bg-blue-600 text-white text-xs font-semibold uppercase tracking-wider sticky top-0">
        <tr>
          <th className="px-4 py-3 border border-blue-500 font-semibold w-10">  S.No         </th>
          <th className="px-6 py-3 border border-blue-500 font-semibold">       Plant        </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold w-40">  ChildCaseIds </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold w-20">  EMPID        </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold">       Designation  </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold">       STATUS       </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold w-20">  EMPID        </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold">       Designation  </th>
          <th className="px-4 py-3 border border-blue-500 font-semibold">       STATUS       </th>
        </tr>
        {/* Filter row */}
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={index}
            className={`transition-all duration-150 ${
              index % 2 === 0 ? "bg-white" : "bg-blue-50"
            } hover:bg-blue-100`}>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium text-center">{index + 1}                   </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium w-60">       {row?.PLANT||""}              </td>
            <td className="px-4 py-3 border border-gray-300 text-blue-700 font-semibold">          {row?.CHILD_CASEID||""}       </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium">            {row?.EMPID||""}              </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium w-40">       {row?.MANPOWER_DESG||""}       </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium w-40">       {row?.STATUS||""}              </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium">            {row?.EMPID||""}              </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium w-40">       {row?.MANPOWER_DESG||""}       </td>
            <td className="px-4 py-3 border border-gray-300 text-gray-700 font-medium w-40">       {row?.STATUS||""}              </td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  </div>
</DialogBody>
  <DialogFooter className="border-t border-gray-200 px-1 py-2 bg-gray-50 rounded-b-2xl">
   <Button
      variant="text"
      color="red"
      onClick={() => 
      {
        setOpen(false);
      }}
      className="font-semibold hover:bg-red-100 text-red-600 font-inter">
      Close
    </Button>
  </DialogFooter>
</Dialog>

<Grid container spacing={2} sx={{ mb:1 ,mt:1}}>
  {/* Left side - HR Status */}
  <Grid container spacing={2} sx={{ mb: 1 }}>
   {/* Right side - Status */}
  <Grid item xs={6}>
   <Card sx={{ p: 1, borderRadius: 2, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
    <Typography
      variant="h6"
      sx={{
        mb: 1,
        p:1,
        fontWeight: 600,
        textAlign: "center", // ✅center text
        background: "linear-gradient(to right, #4facfe, #00f2fe)", // ✅ gradient background
        color: "white",   // ✅ make text readable
        borderRadius: 2, //  ✅ rounded corners
      }}
    >
  MRF Status
</Typography>
    <Grid container spacing={2}>
       {/* Rejected */}
      <Grid item xs={4}>
        <Card 
          sx={{ 
            background: "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
            color: "#6b3e26",
            boxShadow: "0 4px 16px rgba(246, 211, 101, 0.3)",
            borderRadius: 2,
            height: 130
          }}>
          <CardContent sx={{ textAlign: "center", py: 2, px: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
              Raiser Count
            </Typography>
            <Typography variant="h4" sx={{fontWeight:700,mb:0.5 }}>
              {data.OverStatusCount?.RaiserCount || ""}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      {/* Pending */}
      <Grid item xs={4}>
        <Card 
          sx={{ 
            background: "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
            color: "#6b2d2d",
            boxShadow: "0 4px 16px rgba(255, 154, 158, 0.3)",
            borderRadius: 2,
            height: 130
          }}>
          <CardContent sx={{ textAlign: "center", py: 2, px: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
              Pending
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
              {data.OverStatusCount?.Pending || 0}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      {/* Completed */}
      <Grid item xs={4}>
        <Card 
          sx={{ 
            background: "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
            color: "#0a3d62",
            boxShadow: "0 4px 16px rgba(161, 196, 253, 0.3)",
            borderRadius: 2,
            height: 130
          }}>
          <CardContent sx={{ textAlign: "center", py: 2, px: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
              Completed
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
              {data.OverStatusCount?.Approval || ""}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  </Card>
</Grid>
  {/* Left side - HR Status */}
  <Grid item xs={6}>
    <Card sx={{ p: 1, borderRadius: 2, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
      <Typography variant="h6" 
      sx={{
        mb: 1,
        p:1,
        fontWeight: 600,
        textAlign: "center", // ✅ center text
        background: "linear-gradient(to right, #4facfe, #00f2fe)", // ✅ gradient background
        color: "white", // ✅ make text readable
        borderRadius: 2, // ✅ rounded corners
      }}>
        MRF HR Status
      </Typography>
      <Grid container spacing={2}>
        {/* Transfer */}
        <Grid item xs={3}>
          <Card 
            sx={{ 
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
              boxShadow: "0 4px 16px rgba(102, 126, 234, 0.3)",
              borderRadius: 2,
              height: 130
            }}>
            <CardContent sx={{textAlign:"center",py:2,px:2}}>
              <Typography variant="subtitle1" sx={{fontWeight:600,mb:0.5}}>
                Transfer
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
                {data.OverStatusCount?.Transfer || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        {/* Joined */}
        <Grid item xs={3}>
          <Card 
            sx=
            {{ 
              background: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
              color: "white",
              boxShadow: "0 4px 16px rgba(17, 153, 142, 0.3)",
              borderRadius: 2,
              height: 130
            }}>
            <CardContent sx={{ textAlign: "center", py: 2, px: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                Joined
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
                {data.OverStatusCount?.Joined || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        {/* Reverted */}
        <Grid item xs={3}>
          <Card 
            sx={{ 
              background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
              color: "white",
              boxShadow: "0 4px 16px rgba(240, 147, 251, 0.3)",
              borderRadius: 2,
              height: 130
            }}>
            <CardContent sx={{textAlign:"center",py: 2,px: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                Reverted
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
                {data.OverStatusCount?.Reverted || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* WIP */}
        <Grid item xs={3}>
          <Card 
            sx={{ 
              background: "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
              color: "#8B4513",
              boxShadow: "0 4px 16px rgba(252, 182, 159, 0.3)",
              borderRadius: 2,
              height: 130
            }}>
            <CardContent sx={{ textAlign: "center", py: 1, px: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                WIP
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
                {data.OverStatusCount?.WIP || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Card>
  </Grid>
</Grid>
</Grid>
     {/* Table + Bar Graph */}
    <Grid container spacing={2}>
      {/* Data Table on Left */}
      <Grid item xs={7}>
      <Paper sx={{
        width: '100%',height: 270,
        padding: 2,
        border: '1px solid gray',
        borderRadius: '8px',
      }}>
      {/* Search bar */}
      <Box sx={{
        width: '100%',
        height: '100%',
        borderRadius: '5px',
      }}>
      <Box
          sx={{
            width: '100%',
            textAlign: 'center',
            py: 0,
            borderRadius: 1,
            background: 'linear-gradient(90deg, #ff7e5f, #feb47b, #86a8e7)', // gradient background
          }}>
          <h1 style={{ margin: 0, color: 'white', fontWeight: 'bold' }}>
            Plants And Status Counts
          </h1>
        </Box>
        <DataGrid
            rows={data.PlantWiseStatusCount}
            columns={columns}
            onCellClick={handleCellClick}
            getRowId={(row) => row.PLANT} 
            getRowClassName={(params) =>
            params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : ''
            }
            autoHeight={false}
            rowHeight={30}
            columnHeaderHeight={30}
           sx={{
            width: '100%',
            height: '80%',
            '& .MuiDataGrid-columnHeaders': 
            {
              backgroundColor: '#CDC1FF',
            },
            '& .MuiDataGrid-columnHeader': 
            {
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
    </Grid>
      {/* Bar Graph on Right */}
     <Grid item xs={5}>
      <Paper sx={{ height: 270, p: 1 }}>
      {/* Centered Title */}
        <Typography 
          variant="h6" 
          gutterBottom 
          sx={{ textAlign: 'center', fontWeight: 700 }}>
          Plants vs Status
        </Typography>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={chartData || []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="status" 
              tick={{fontSize: 14, fontWeight: 600, fill: '#333' }} 
            />
            <YAxis 
              tick={{fontSize: 14, fontWeight: 600, fill: '#333' }} 
            />
            <Tooltip />
            <Legend 
              wrapperStyle={{ fontSize: 13, fontWeight: 600 }} 
            />
            {(data?.PlantWiseStatusCount || []).map((plant,idx) => (
              <Bar 
                key={idx} 
                dataKey={plant.PLANT} 
                fill={["#1976d2", "#4caf50", "#ff9800", "#f44336"][idx % 4]} 
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Paper>
     </Grid>
    </Grid>

   <div className="p-2 bg-gray-50 rounded-lg mt-5">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-400 to-purple-500 px-2 py-1">
          <h2 className="text-white font-semibold text-lg text-center">
           Aging Analaysis For Approvals
            {/* Aging Analaysis For HR */}
          </h2>
        </div>
       {/* Table */}
    <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
  <table className="w-full border-collapse min-w-max">
    <thead className="bg-purple-100">
      <tr className="text-sm">
         <th className="p-2 border border-gray-300 text-left">S.No</th>
        <th className="p-2 border border-gray-300 text-left">Plant</th>
        <th className="p-2 border border-gray-300 text-left">GM</th>
        <th className="p-2 border border-gray-300 text-left">PRJ_HEAD</th>
        <th className="p-2 border border-gray-300 text-left">FUNC_HEAD</th>
        <th className="p-2 border border-gray-300 text-left">SP</th>
        <th className="p-2 border border-gray-300 text-left">HOD</th>
        <th className="p-2 border border-gray-300 text-left">EVC</th>
        <th className="p-2 border border-gray-300 text-left">Average</th>
        <th className="p-2 border border-gray-300 text-left">Action</th>
      </tr>
    </thead>
    <tbody className="bg-white">
      {rows1.map((plant, pIndex) => {
        const children = plant.children || [];
        console.log(plant.plant_average_delays);
        return (
          <Fragment key={plant.PLANT}>
            <tr className="border-b border-gray-200 hover:bg-purple-50 transition-colors duration-200 text-sm">
              <td className="px-2 py-1 p-1 border border-gray-300">{pIndex + 1}</td>
              <td className="px-2 py-1 p-1 border border-gray-300 font-bold">{plant.PLANT}</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.RAISER_to_GM }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.GM_to_PRJ }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.PRJ_to_FUNC }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.FUNC_to_SP }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.RAISER_to_HO_HOD }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.HO_HOD_to_EVC }</td>
              <td className="px-2 py-1 p-1 border border-gray-300">{plant.plant_average_delays.Average}</td>
              <td className="px-2 py-1 border border-gray-300  text-center">
                <button
                  onClick={() => toggleRow(plant.PLANT)}
                  className="px-3 py-1 bg-purple-500 text-white rounded text-sm">
                  {expandedRow === plant.PLANT ? "Hide" : "Expand"}
                </button>
              </td>
            </tr>
            {/* Expanded Subtable */}
            {expandedRow === plant.PLANT && (
              <tr>
                <td colSpan="10" className="p-4 bg-purple-50 border-b border-gray-200">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300 rounded-md min-w-max">
                      <thead className="bg-purple-200">
                        <tr>
                          <th className="p-1 border border-gray-300 text-left">CaseId      </th>
                          <th className="p-1 border border-gray-300 text-left">SubCaseIds  </th>
                          <th className="p-1 border border-gray-300 text-left">Designation </th>
                          <th className="p-1 border border-gray-300 text-left">Raiser      </th>
                          {children.length > 0 &&
                            Object.keys(children[0].delays).map((key) => (
                              <th key={key} className="p-2 border border-gray-300 text-left">
                                {key}
                              </th>
                            ))
                            }
                        </tr>
                      </thead>
                      <tbody>
                        {children
                          .filter(c => c.STATUS === "WIP")
                          .map((child) => (
                            <tr key={child.CHILD_CASEID} className="hover:bg-purple-100">
                              <td className="p-1 border border-gray-300 font-bold">{child.CASEID}       </td>
                              <td className="p-1 border border-gray-300 font-bold">{child.CHILD_CASEID}</td>
                              <td className="p-1 border border-gray-300">{child.MANPOWER_DESG}</td>
                              <td className="p-1 border border-gray-300">{child.RAISER}</td>
                              {Object.keys(child.delays).map((key) => (
                                <td key={key} className="p-2 border border-gray-300">
                                  {child.delays[key] !== null ? child.delays[key] : "-"}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </tbody>
  </table>
</div>
</div>
</div>

    <div className="p-2 bg-gray-50 rounded-lg mt-5">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-400 to-purple-500 px-2 py-1 text-center">
          <h2 className="text-white font-semibold text-lg text-center">
            Aging Analysis For HR
          </h2>
        </div>
        {/* Table */}
        <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
          <table className="w-full border-collapse min-w-max">
            <thead className="bg-purple-100">
              <tr className="text-sm">
                <th className="p-2 border border-gray-300 text-left">S.No</th>
                <th className="p-2 border border-gray-300 text-left">Plant</th>
                <th className="p-2 border border-gray-300 text-left">WIP</th>
                <th className="p-2 border border-gray-300 text-left">JOINED</th>
                <th className="p-2 border border-gray-300 text-left">TRANSFER</th>
                <th className="p-2 border border-gray-300 text-left">REVERTED</th>
                <th className="p-2 border border-gray-300 text-left">Average</th>
                <th className="p-2 border border-gray-300 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {rows2.map((plant, pIndex) => 
              {
                const children = plant.children || [];
                return (
                  <Fragment key={plant.PLANT}>
                    <tr className="border-b border-gray-200 hover:bg-purple-50 transition-colors duration-200 text-sm">
                      <td className="px-2 py-1 border border-gray-300">
                        {pIndex + 1}
                      </td>
                      <td className="px-2 py-1 border border-gray-300 font-bold">
                        {plant.PLANT}
                      </td>
                      <td className="px-2 py-1 border border-gray-300">
                        {plant.plant_average_delays?.WIP ?? ""}
                      </td>
                      <td className="px-2 py-1 border border-gray-300">
                        {plant.plant_average_delays?.Joined ?? ""}
                      </td>
                      <td className="px-2 py-1 border border-gray-300">
                        {plant.plant_average_delays?.Transfer ?? ""}
                      </td>
                      <td className="px-2 py-1 border border-gray-300">
                        {plant.plant_average_delays?.Reverted ?? ""}
                      </td>
                      <td className="px-2 py-1 border border-gray-300 font-bold">
                        {plant.plant_average_delays?.Average ?? ""}
                      </td>
                      <td className="px-2 py-1 border border-gray-300 text-center">
                        <button
                          onClick={() => handleRowToggle(plant.PLANT)}
                          className="px-3 py-1 bg-purple-500 text-white rounded text-sm"
                        >
                          {expandedRow1 === plant.PLANT ? "Hide" : "Expand"}
                        </button>
                      </td>
                    </tr>
                    {/* Expanded Subtable */}
                    {expandedRow1 === plant.PLANT && (
                      <tr>
                        <td
                          colSpan="10"
                          className="p-4 bg-purple-50 border-b border-gray-200">
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm border border-gray-300 rounded-md min-w-max">
                              <thead className="bg-purple-200">
                                <tr>
                                   <th className="p-2 border border-gray-300 text-left">
                                    Case ID
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    ChildCaseID
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    Raiser
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    Designation
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    WIP
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    JOINED
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    TRANSFER
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    REVERTED
                                  </th>
                                  <th className="p-2 border border-gray-300 text-left">
                                    Average
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {children
                                  .map((child) => (
                                    <tr
                                      key={child.CHILD_CASEID}
                                      className="hover:bg-purple-100"
                                     >
                                      <td className="p-1 border border-gray-300 font-bold">
                                        {child.CASEID}
                                      </td>
                                      <td className="p-1 border border-gray-300 font-bold">
                                        {child.CHILD_CASEID}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.RAISER}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.MANPOWER_DESG}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.delays.WIP ?? "-"}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.delays.Joined ?? "-"}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.delays.Transfer ?? "-"}
                                      </td>
                                      <td className="p-1 border border-gray-300">
                                        {child.delays.Reverted ?? "-"}
                                      </td>
                                      <td className="p-1 border border-gray-300 font-bold">
                                        {child.delays.Average ?? "-"}
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
<div className="p-2 bg-gray-50 rounded-lg mt-5">
  <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
    {/* Header */}
    <div className="bg-gradient-to-r from-orange-400 to-purple-500 px-2 py-2 text-center">
      <h2 className="text-white font-semibold text-lg text-center">
        HR Analysis Report
      </h2>
    </div>
    {/* 🔹 Filters */}
    <div className="flex flex-wrap gap-3 p-3 bg-gray-100 border-b border-gray-300">
      <select
          value={plant1}
          onChange={(e) => 
          {
            setPlant1(e.target.value);
            fetchData3(e.target.value,designation1,year1); // apply filter
          }}
        className="px-3 py-2 border border-gray-300 rounded-md text-sm">
        <option value="">All Plants</option>
        <option value="2000 - My Home Constructions HO">2000 - My Home Constructions HO</option>
        <option value="2109 - My Home Nishada">2109 - My Home Nishada</option>
        <option value="2152 - My Home Tridasa">2152 - My Home Tridasa</option>
      </select>

      <select
          value={designation1}
            onChange={(e) => 
            {
              setDesignation1(e.target.value);
              fetchData3(plant1,e.target.value,year1); // apply filter
            }}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm">
          <option value="">All Designations</option>
          <option value="3D Visualiser">3D Visualiser</option>
          <option value="Advisor">Advisor</option>
          <option value="Assistant">Assistant</option>
      </select>
      <select
          value={year1}
          onChange={(e) => 
          {
            setYear1(e.target.value);
            fetchData3(plant1,designation1,e.target.value); // apply filter
          }}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm">
            <option value="">Select Year </option>
            <option value="2023">2023    </option>
            <option value="2024">2024    </option>
            <option value="2025">2025    </option>
      </select>
      {/*🔹No need to call API again, just filter frontend*/}
        <button onClick={resetFilters}
            className="bg-red-500 text-white px-4 py-2 rounded shadow hover:bg-red-600">
            Reset
        </button>
    </div>
    {/* Table */}
    <div className="overflow-x-auto overflow-y-auto max-h-[300px]">
      {loading ? (
        <p className="p-4 text-center text-gray-600">Loading...</p>
      ) : (
        <table className="w-full border-collapse min-w-max">
         <thead className="bg-purple-100 sticky top-0 z-10">
          <tr className="text-sm">
            <th className="p-2 border border-gray-300 text-left">S.No     </th>
            <th className="p-2 border border-gray-300 text-left">Plant Code</th>
            <th className="p-2 border border-gray-300 text-left">Designation</th>
            <th className="p-2 border border-gray-300 text-left">Planned</th>
            <th className="p-2 border border-gray-300 text-left">MRF Raised Count</th>
            <th className="p-2 border border-gray-300 text-left">Joined Count</th>
            <th className="p-2 border border-gray-300 text-left">Transfer Count</th>
            <th className="p-2 border border-gray-300 text-left">Existing Count</th>
            <th className="p-2 border border-gray-300 text-left">Total</th>
          </tr>
         </thead>
          <tbody className="bg-white">
            {rows3.map((item, index) => (
              <tr
                key={index}
                className="border-b border-gray-200 hover:bg-purple-50 transition-colors duration-200 text-sm">
                <td className="px-2 py-1 border border-gray-300">{index + 1}                        </td>
                <td className="px-2 py-1 border border-gray-300 font-bold">{item.Plant_code}        </td>
                <td className="px-2 py-1 border border-gray-300">{item.Designation}                 </td>
                <td className="px-2 py-1 border border-gray-300 font-bold">{item.Total_Requirement} </td>
                <td className="px-2 py-1 border border-gray-300">{item.MRF_Raised_count}            </td>
                {/* <td className="px-2 py-1 border border-gray-300">{item.Designation_count}</td> */}
                <td className="px-2 py-1 border border-gray-300">{item.Joined_count}                </td>
                <td className="px-2 py-1 border border-gray-300">{item.Transfer_count}              </td>
                <td className="px-2 py-1 border border-gray-300">{item.Existing_count}              </td>
                <td className="px-2 py-1 border border-gray-300 font-bold">{item.Total}             </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
</div>
    </>
  );
}
