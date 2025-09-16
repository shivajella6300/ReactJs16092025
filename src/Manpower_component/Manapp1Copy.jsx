import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import CurrentDateField from "./CurrentDateField";
import {
  Typography,
  Button,
  CircularProgress,
} from "@mui/material";

function Manapp({caseId}) 
{
  const navigate = useNavigate();
  const { case_id } = useParams();
  
  const [userToken] = useState(() => JSON.parse(localStorage.getItem('userInfo')) || {});
  // State for tracking form submission attempt
  const [attempted, setAttempted] = useState(false);
  // Track validation errors
  const [errors, setErrors] = useState({});
  console.log(case_id);
  const [formData, setFormData] = useState({
    plant: "",
    caseid: "",
    rdate: "",
    requestor: "",
    rmail_id: "",
    department: "",
    jobtype: "",
    recruitmentcycle: "",
    Position: "",
    qualf: "",
    exyear: "",
    hiringfor: "",
    reportingto: "",
    req_pers: "",
    tecskill: "",
    soft_skill: "",
    jdesc: "",
    uremarks: "",
    remarks: "",
    approve: "",
    hodremarks: "",
  });
  console.log(formData);

  const [currentTask, setCurrentTask] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [deptdesigndata,setDeptDesign]=useState({ empDept: '', empDesignation: '' });
  useEffect(() => {
     const uid = userToken.Emp_Id;
      axios
        .get(
          `http://192.168.8.91:8084/inactive/phpapi/get_empdetails.php?uid=${uid}`
        )
        .then((res) => {
          if (res.data.status === "success") {
            const user = res.data.user;
            setDeptDesign(
            {
              empDept:user.dept,
              empDesignation:user.designation
             }
            )
          }
        })
        .catch((err) => 
        {
          console.error("Failed to fetch user data", err);
        });
    }, []);
//ManPower Close Status Process-----
const  manPowerData =
{
  case_id : case_id
}

const manPowerCloseStatus = async () => {
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: 'Do you want to close the Manpower Status?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Yes, Close it!',
  });

  if (result.isConfirmed) 
  {
    try {
      const closeStatusResponse = await fetch('http://127.0.0.1:8000/api/manpowerClose', 
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": `Bearer ${userToken.token}`,
        },
        body: JSON.stringify(manPowerData),
      });
      //const responseData = await closeStatusResponse.json();
      Swal.fire({
        title: 'Closed!',
        text: 'Manpower status has been closed.',
        icon: 'success',
      });
      navigate('/dashboard');
    } catch (err) {
      console.error('Error in updating the Manpower Close Status ------------', err);
      Swal.fire({
        title: 'Error!',
        text: 'Something went wrong while closing.',
        icon: 'error',
      });
    }
  }
};
  useEffect(() => 
  {
    const fetchFormData = async () => 
    {
      if (!case_id || !userToken.token) return;
      try 
      {
        const response = await axios.get(`http://127.0.0.1:8000/api/manpower-data/${case_id}`, {
          headers: 
          {
            Authorization: `Bearer ${userToken.token}`,
          },
        });
        console.log("Fetched formData:", response.data);
        console.log("API said CUR_TASK =", response.data.CUR_TASK);
        if (response.data) {
          setFormData(prev => ({
            ...prev,
            ...response.data,
            caseid: response.data.CHILD_CASEID,
          }));

          if (response.data.CUR_TASK) 
          {
            setCurrentTask(response.data.CUR_TASK);
          }
        }
      }
       catch (error) 
      {
        console.error("Failed to fetch form data:", error);
      }
    };

    fetchFormData();
  }, [case_id, userToken.token]);

  const handleChange = (e) => 
  {
    const {name,value} = e.target;
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = {...prev};
        delete newErrors[name];
        return newErrors;
      });
    }
    setFormData((prevFormData) => ({
      ...prevFormData,
      [name]: value,
    }));
  };

  // Helper to determine the dynamic remarks field name
  const getDynamicRemarksKey = (task) => {
    if (task && typeof task === "string" && task.trim() !== "") {
      return `${task.toLowerCase().replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_]/g, '')}remarks`;
    }
    return "default_gm_remarks";
  };
  const remarksFieldKey = getDynamicRemarksKey(currentTask);

  // Validate the form
  const validateForm = () => 
  {
    const newErrors = {};
    // Check required fields
    const requiredFields = [remarksFieldKey];
    requiredFields.forEach(field => {
      if (!formData[field] || formData[field].trim() === '') 
      {
        newErrors[field] = `${field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} is required`;
      }
    });
    setErrors(newErrors);
    console.log(newErrors);
    console.log(remarksFieldKey);

    return Object.keys(newErrors).length === 0;
  };

 const handleSubmit = async (e) => 
{
  e.preventDefault();
  setAttempted(true);
  const isValid = validateForm(); // Re-enable validation
  if (!isValid) 
  {
    Swal.fire({
      icon: 'error',
      title: 'Validation Error',
      text: 'Please check all required fields.',
    });
    return;
  }
  // Ask for confirmation
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: 'Do you want to approve this request?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Yes, Approve',
    cancelButtonText: 'No, Reject',
    reverseButtons: true,
  });

  // Determine approve or reject based on user's choice
  const isApprove  = result.isConfirmed;
  const actionText = isApprove ? 'Approve' : 'Reject';
  try {
    const payload = 
    {
      case_id  : case_id,
      [remarksFieldKey]: formData[remarksFieldKey],
      approve: actionText,
      user: userToken.token,
      cur_tas: currentTask,
      department: formData.DEPT,
      loc: formData.PLANT,
    };
    console.log('paylod:',payload);
    // Choose endpoint based on currentTask
    let endpoint;
    let role;
    switch (currentTask) 
    {
      case "GM":
        role = "GM";
        endpoint = `/api/manpower-gm-data/${case_id}`;
        break;
      case "PRJ_HEAD":
        role = "PRJ_HEAD";
        endpoint = `/api/manpower-prj-data/${case_id}`;
        break;
      case "FUNC_HEAD":
        role = "FUNC_HEAD";
        endpoint = `/api/manpower-func-data/${case_id}`;
        break;
      case "SP":
        role = "SP";
        endpoint = `/api/manpower-sp-data/${case_id}`;
        break;
      case "EVC":
        role = "EVC";
        endpoint = `/api/manpower-evc-data/${case_id}`;
        break;
      case "HOD":
        role = "HOD";
        endpoint = `/api/manpower-hod-data/${case_id}`;
        break;
      default:
        role = "APPROVER";
        endpoint = `/api/manpower-app-data/${case_id}`;
    }

    const response = await axios.post(
      `http://127.0.0.1:8000${endpoint}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${userToken.token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    if (response.statusText === "OK") {
      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: `${role} ${actionText} Successfully`,
      });
      navigate('/participants');
    } else {
      Swal.fire({
        icon: 'error',
        title: `${role} Failed to ${actionText}`,
        text: response.data?.message || 'Something went wrong on the server.',
      });
    }
  } 
  catch (error) 
  {
    console.error('Error submitting form:', error);
    setModalType("error");
    setShowModal(true);
  }
   finally 
   {
    setIsLoading(false);
   }
};
  // Handle back navigation
  const handleBack = () => {
    navigate(-1);
  };

  // Get field class for styling with rounded-xl and blue borders
  const getFieldClass     = (fieldName) => 
    {
    const baseInputClass  =  "w-full px-4 border-blue-500 py-2 border-2 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500";
    const baseSelectClass =  "w-full px-4 border-blue-500 py-2 border-2 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500";
    const requiredFields  = [remarksFieldKey, 'approve'];
    const isReadOnly      = [
                              'plant', 'caseid', 'rdate', 'requestor', 'rmail_id', 'department', 
                              'jobtype', 'recruitmentcycle', 'Position', 'qualf', 'exyear', 
                              'hiringfor', 'reportingto', 'req_pers', 'tecskill', 'soft_skill', 
                              'jdesc', 'uremarks', 'hodremarks'
                            ].includes(fieldName);
    const hasError = (errors[fieldName] || (attempted && requiredFields.includes(fieldName) &&
        (!formData[fieldName] || formData[fieldName].trim() === ''))) && !isReadOnly;
    const baseClass = fieldName === 'approve' ? baseSelectClass : baseInputClass;
    if (hasError) 
    {
      return `${baseClass} border-red-500 focus:ring-red-500 bg-red-50`;
    }
    if (isReadOnly) 
    {
      return ` ${baseInputClass}  bg-blue-80 text-sm border-blue-300 focus:ring-blue-500`;
    }
      return ` ${baseClass}       border-blue-800 focus:ring-blue-500 focus:border-blue-600 hover:border-blue-600`;
  };
  
  return (
    <div className="max-w-full p-4 mx-auto mt-1 bg-white border-2 border-blue-200 shadow-lg page-container rounded-xl page-border-blue">
      {/* Header with Title and Back Button */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex justify-center flex-grow">
          <div className="bg-[#3D90D7] px-5 py-1.5 rounded-xl inline-block border-2 border-blue-400">
            <h1 className="text-xl font-bold  text-white">Manpower Requisition Form</h1>
          </div>
        </div>
        <button
          onClick={handleBack}
          className="text-white bg-gradient-to-br from-[#3D90D7] via-[#3D90D7] to-[#3D90D7] hover:bg-gradient-to-r hover:from-[#3D90D7] hover:to-[#d09693] rounded-full p-2 transition-all duration-200 hover:shadow-lg border-2 border-blue-400"
          title="Go Back"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
      </div>
      
      <div className="h-0.5 bg-blue-500 w-full mb-3"></div>
      {
        formData.STATUS !== "Reverted" && formData.STATUS == "TO_DO" ? (
          currentTask && (
            <Typography
              variant="subtitle1"
              align="center"
              color="white"
              gutterBottom
              sx={{
                background: 'linear-gradient(to right, #4f46e5, #06b6d4)',
                color: 'white',
                padding: '8px',
                borderRadius: '8px'
              }}
            >
              Current Task: {currentTask} - (Remarks input field name: {remarksFieldKey})
            </Typography>
          )
        ) : (
          <Typography
            variant="subtitle1"
            align="center"
            color="white"
            gutterBottom
            sx={{
              background: 'linear-gradient(to right, #4f46e5, #06b6d4)',
              color: 'white',
              padding: '8px',
              borderRadius: '8px'
            }}
          >
            Closing Form
          </Typography>
        )
      }
      <form onSubmit={handleSubmit} className="space-y-0.5" noValidate>
{/**-----------------------------------------------Start Basic Information Here--------------------------------------------------*/}
    <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100">
          {/* Row 1: Location / Case ID / Date */}
        <h1 className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
          Basic Information:
        </h1>
          <div className="flex flex-wrap mb-4 -mx-2">
           <div className="w-full px-2 sm:w-1/4">
            <label className="block mb-1 font-medium text-blue-800 text-sm">
              Location 
            </label>
            <input
                type="text"
                name="plant"
                value={formData.PLANT}
                readOnly
                className={getFieldClass("plant")}
              />
          </div>
            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 font-medium text-sm text-blue-800">
                Case ID 
              </label>
              <input
                  type="text"
                  name="caseid"
                  value={formData.CHILD_CASEID}
                  readOnly
                  className={`${getFieldClass("caseid")} border-[1px]`}
               />
            </div>
            <div className="w-full px-2 sm:w-1/2">
              <CurrentDateField value={formData.tdate} />
            </div>
          </div>

          {/* Row 2: Full Name / Role */}
          <div className="flex flex-wrap mb-4 -mx-2">
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Requestor</label>
              <input
              type="text"
              name="requestor"
              value={formData.RAISER}
              readOnly
              className={`${getFieldClass("requestor")} border-0 outline outline-[0.5px] outline-gray-300`}             />
              </div>
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Department</label>
                <input
                    type    = "text"
                    name    = "requestor"
                    value   = {deptdesigndata.empDept}
                    readOnly
                    className={`${getFieldClass("requestor")} border-0 outline outline-[0.5px] outline-gray-300`}/>
              </div>
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Designation</label>
                <input
                  type="text"
                  name="rmail_id"
                  value={deptdesigndata.empDesignation}
                  readOnly
                  className={getFieldClass("rmail_id")}
                />
              </div>

              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Requestor Email</label>
                  <input
                    type="email"
                    name="rmail_id"
                    value={formData.REQ_MAIL}
                    readOnly
                    className={getFieldClass("rmail_id")}
                  />
              </div>
          </div>
        </div>
{/*******************************************-----End Of Basic Information----**********************************************/}



{/**********************************************Start Job Requisition Details:*********************************/}
{/* Card 2: Department and Job Details */}
        <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100 !mb-4">
           <h1 className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
            Job Requisition Details:
            </h1>
          {/* Row 3: Email / Phone */}
          <div className       = "flex flex-wrap mb-4 -mx-2 mt-[18px]">
            <div className     = "w-full px-2 sm:w-1/5">
              <label className = "block mb-1 text-blue-800 text-sm">
                Requestor Department 
              </label>
               <input
                  type="text"
                  name="department"
                  value={formData.DEPT}
                  readOnly
                  className={getFieldClass("department")}
                />
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Required for Job Title 
              </label>
               <input
              type="text"
              name="jobtype"
              value={formData.MANPOWER_DESG}
              readOnly
              className={getFieldClass("jobtype")}
            />
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">Employee Level </label>
              <input
                type="text"
                name="recruitmentcycle"
                value={formData.RECRUIT_CYCLE}
                readOnly
                className={getFieldClass("recruitmentcycle")}/>
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Type of Employment{" "}
              </label>
                <input
                  type="text"
                  name="Position"
                  value={formData.POSITION}
                  readOnly
                  className={getFieldClass("Position")}
              />
            </div>
             <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Qualification 
              </label>
              <input
                  type="text"
                  name="qualf"
                  value={formData.EDUCATION}
                  readOnly
                  className={getFieldClass("qualf")}
              />
            </div>
          </div>
          
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 text-blue-800 text-sm">
                Experience in Years 
              </label>
              <input
                type="text"
                name="exyear"
                value={formData.EXP}
                readOnly
                className={getFieldClass("exyear")}
              />
             
            </div>
            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 text-blue-800 text-sm">Hiring For</label>
                <input
                  type="text"
                  name="hiringfor"
                  value={formData.RECRUIT_FOR}
                  readOnly
                  className={getFieldClass("hiringfor")}
                />
            </div>

            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 text-blue-800 text-sm">
                Reporting To 
              </label>
              <input
                type="text"
                name="reportingto"
                value={formData.REPORTING}
                readOnly
                className={getFieldClass("reportingto")}
              />
            </div>
            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 text-blue-800 text-sm">
                Required Persons
              </label>
              <input
                type="text"
                name="req_pers"
                value={formData.NUM_REQUIRE}
                readOnly
                className={getFieldClass("req_pers")}
              />
            </div>
          </div>
        </div>
{/**********************************************End Of Job Requisition Details:******************************/}


{/***********************************************Start Required Skills:*****************************************************/}
     <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100 !mb-4">
          <h1 className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
          Required Skills:
          </h1>
          {/* Row 4: Technical Skills / Soft Skills */}
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Technical Skills: 
              </label>
               <textarea
                  name="tecskill"
                  id="tecskill"
                  value={formData.TECH_SKILLS}
                  rows="1"
                  maxLength="100"
                  readOnly
                  className={getFieldClass("tecskill")}
                ></textarea>
            </div>

            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Soft Skills:
              </label>
               <textarea
                  name="soft_skill"
                  id="soft_skill"
                  value={formData.SOFT_SKILLS}
                  rows="1"
                  maxLength="100"
                  readOnly
                  className={getFieldClass("soft_skill")}
                ></textarea>
            </div>
          </div>

          {/* Job Descriptions / Remarks */}
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Job Description: 
              </label>
               <textarea
                  name="jdesc"
                  id="jdesc"
                  value={formData.JOB_DESC}
                  rows="1"
                  maxLength="100"
                  readOnly
                  className={getFieldClass("jdesc")}
                ></textarea>
            </div>

            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                User Remarks: 
              </label>
              <textarea
                name="uremarks"
                id="uremarks"
                value={formData.REMARKS}
                rows="1"
                maxLength="100"
                readOnly
                className={getFieldClass("uremarks")}
              ></textarea>
            </div>
          </div>
        </div>
{/***********************************************End Required Skills:*****************************************************/}
        {/* HOD Remarks (conditionally displayed and read-only if EVC) */}
        {currentTask === "EVC" && formData.hodremarks && (
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full">
              <label className="block mb-1 text-blue-800 text-sm">
                HOD Remarks (Previous Stage):
              </label>
              <textarea
                name="hodremarks"
                value={formData.hodremarks}
                rows="1"
                readOnly
                className={getFieldClass("hodremarks")}
              ></textarea>
            </div>
          </div>
        )}
    <div className="max-w-5xl mx-auto mt-8">
        <div className="text-center mb-4">
           <h2 className="text-lg font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-400 px-3 py-1 rounded-lg inline-block shadow-sm">
             Job Requirement Details
          </h2>
        </div>
      <div className="bg-white rounded-xl border-2 border-blue-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-blue-500 to-blue-400">
            <tr>
              <th className="px-4 py-3 text-center text-white font-semibold text-sm">
                SNO
              </th>
              <th className="px-4 py-3 text-center text-white font-semibold text-sm">
                Job Title
              </th>
              <th className="px-4 py-3 text-center text-white font-semibold text-sm">
                Req By Date
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <td className="px-4 py-3 text-center text-gray-700 text-sm">
               1
              </td>
              <td className="px-4 py-3 text-center text-gray-700 text-sm">
                {formData.JOB_TIT}
              </td>
              <td className="px-4 py-3 text-center text-gray-700 text-sm">
                {formData.REQ_BY_DT
                  ? new Date(formData.REQ_BY_DT).toLocaleDateString("en-GB") // dd/mm/yyyy
                  : ""}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

       {/* Row 9: Dynamic Remarks / Approve */}
       {formData.STATUS !== "Reverted" && formData.STATUS=="TO_DO" &&(
           <div className="flex flex-wrap  !mt-4 !mb-4 -mx-2">
          <div className="w-full px-2 sm:w-1/2">
            <label htmlFor={remarksFieldKey} className="block text-sm mb-1 text-blue-800">
              {currentTask ? `${currentTask} Remarks` : "GM Remarks"}
              <span className="text-red-600">*</span>:
            </label>
            <textarea
              name={remarksFieldKey}
              disabled={formData.STATUS === "Reverted"}
              id={remarksFieldKey}
              value={formData[remarksFieldKey] || ""}
              onChange={handleChange}
              rows="1"
              maxLength="100"
              required
              className={`${getFieldClass(remarksFieldKey)} ${
                formData.STATUS === "Reverted" ? "bg-gray-200 cursor-not-allowed" : ""
              }`}
            />
            {errors[remarksFieldKey] && attempted && (
              <div className="mt-1 text-xs text-red-500">Please Enter Hod Remarks</div>
            )}
          </div>
        </div>
       )}
    </div>
       <div className="flex justify-center mt-6">
        {(formData.STATUS === "Reverted" && formData.STATUS !=="TO_DO") ? (
          <Button
            onClick={manPowerCloseStatus} // Replace with your actual close handler
            variant="contained"
            color="primary"
            className="px-6 py-2 font-medium text-gray-700 bg-gray-200  hover:bg-blue-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2">
            Close
          </Button>
        ) : (
          <Button
            type    ="submit"
            variant ="contained"
            color="primary"
            disabled={isLoading || !formData.caseid}
            startIcon={isLoading ? <CircularProgress size={20} /> : null}
            className="px-6 py-2 font-medium text-white bg-blue-600 border-2 border-blue-600 hover:bg-blue-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
           >
            {isLoading ? "Submitting..." : "Submit"}
          </Button>
        )}
      </div>
      </form>
    </div>
  );
}

export default Manapp;