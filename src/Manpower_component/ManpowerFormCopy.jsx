import React, { useState, useEffect } from "react";
import axios from "axios";
import CurrentDateField from "./CurrentDateField";
import './stylePage.css';
import { useNavigate } from 'react-router-dom'; // Make sure this is imported
import Swal from 'sweetalert2';

const ManpowerForm = () => 
{
  const navigate = useNavigate(); // Initialize navigate hook
  const [userToken,setUserToken] = useState(() => 
  {
    return JSON.parse(localStorage.getItem('userInfo')) || {};
  });
  const [attempted, setAttempted] = useState(false);
  const [data     , setData]=useState([]);
  const [errors   ,  setErrors] = useState({});

  const [formData , setFormData] = useState({
    loc: "",
    caseid: "",
    tdate: new Date().toISOString().split("T")[0],
    requestor: "",
    empDept:"",
    empDesignation:"",
    department: "",
    rmail_id: "",
    jobtype: "",
    tecskill: "",
    soft_skill: "",
    recruitmentcycle: "Senior Management",
    Position: "Regular",
    qualf: "",
    exyear: "",
    hiringfor: "New",
    reportingto: "",
    req_pers: "",
    job_descp: "",
    remarks: "",
  });

  const Token = JSON.parse(localStorage.getItem('userInfo'));
  const [plantOptions, setPlantOptions] = useState([]);
  const [deptList, setDeptList] = useState([]);
  const [desgList, setDesgList] = useState([]);
  const [userDetailsFetched, setUserDetailsFetched] = useState(false);
  const [jobRows, setJobRows] = useState([]);
  //------------ModalState-----------------
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [plantCodeEmps,setplantCodeEmps]=useState([]);

  const validateReqPers = (e) => 
  {
      const { name, value } = e.target;
      const newErrors = { ...errors };
      const tempFormData = 
      {
        ...formData,
        [name]: value,
      };
    const matchedRow = data.find(
      (row) =>
        row.Plant_code.slice(0, 4) === tempFormData.loc.slice(0, 4) 
      && row.Designation.trim().toLowerCase() === tempFormData.jobtype.trim().toLowerCase()
    );
    if (!matchedRow) {
      newErrors.req_pers = "No matching job title found for selected plant.";
      setErrors(newErrors);
      return;
    }
  const totalReq = parseInt(matchedRow.Total_Requirement || "0", 10);
  const enteredReq = parseInt(tempFormData.req_pers || "0", 10);
  if (enteredReq > totalReq) {
    newErrors.req_pers = `Only ${totalReq} position(s) allowed for this Job Title at selected Plant`;
    setErrors(newErrors);
  } else {
    setErrors((prev) => {
      const newErr = {...prev};
      delete newErr.req_pers;
      return newErr;
    });
  }
};

  const plantCodeemployees=async(e)=>
  {
      const plantSlice = e.slice(0,4);
      const fetchplantCodeemps = await fetch(`http://192.168.8.91:8084/inactive/phpapi/get_emp_by_plant.php?plant_code=${plantSlice}`,{
      method:"GET"
    })
    const employs = await fetchplantCodeemps.json();
    if (Array.isArray(employs.data)) 
      {
        setplantCodeEmps(employs.data);
      } 
      else 
      {
        console.error("Expected array but got:", employs.data);
        setplantCodeEmps([]); // fallback to empty array
      }
  } 
  const fetchUploadGetData = async()=>
   {
      try
      {
       const response = await axios.get('http://127.0.0.1:8000/api/manpower-upload-get',
        {
          headers:
            {
              "Content-Type":"application/json",
              Accept:'application/json',
              Authorization:`Bearer  ${userToken.token}`
            }
      }) 
       if(response.data && Array.isArray(response.data.data))
       {
          setData(response.data.data);
       }
      }
      catch(error)
      {
        console.error("Data is not in the Array Format here---");
      }
    }
  useEffect(() => 
  {
    axios
      .get("http://192.168.8.91:8084/inactive/phpapi/plant_api.php")
      .then((res) => 
      {
        setPlantOptions(res.data);
      })
      .catch((err) => 
      {
        console.error("Failed to fetch plant data", err);
      });
  }, []);
  useEffect(() => 
  {
  const fetchDeptAndDesg = async () => 
  {
    try 
    {
      const response = await axios.get('http://127.0.0.1:8000/api/dept', 
      {
        headers: 
        {
          Accept: 'application/json',
          Authorization: `Bearer ${userToken.token}`, // use same token format
        },
      });
      const departments  = response.data.departments;
      const designations = response.data.designations;
      setDeptList(departments);
      setDesgList(designations);
    } 
    catch (error) 
    {
      console.error('Failed to fetch dept/desig data', error);
    }
  };
  fetchDeptAndDesg();
  fetchUploadGetData();
}, []);
 useEffect(() => 
{
   const uid = Token.Emp_Id;
    axios
      .get(
        `http://192.168.8.91:8084/inactive/phpapi/get_empdetails.php?uid=${uid}`
      )
      .then((res) => 
      {
        if (res.data.status === "success") 
        {
          const user = res.data.user;
          setFormData((prev) => ({
            ...prev,
            requestor: user.name,
            rmail_id: user.email,
            empDept:user.dept,
            empDesignation:user.designation,
          }));
        }
        setUserDetailsFetched(true);
      })
      .catch((err) => 
      {
        console.error("Failed to fetch user data", err);
        setUserDetailsFetched(true); // Make sure the form still loads even if API fails
      });
  }, []);
const handleChange = async (e) => 
{
  const {name,value} = e.target;
  //Clear Error for this field when user starts typing
  if (errors[name]) 
  {
    setErrors((prev) =>
    {
      const newErrors = { ...prev };
      delete newErrors[name];
      return newErrors;
    });
  }
  // Update formData
  setFormData((prev) => ({
    ...prev,
    [name]: value,
  }));
  // For loc change: fetch caseid as before
  if (name === "loc") {
    setJobRows([]);
    if (value.trim() === "") 
    {
      setFormData((prev) => 
      ({
        ...prev,
        caseid: "",
      }));
      return;
    }
    try 
    {
      const response = await axios.post(
        "http://127.0.0.1:8000/api/fetch-gpnum",
        { plant:value},
        {
          headers: 
         {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${userToken.token}`,
          },
        }
      );
      setFormData((prev)=>({
        ...prev,
        caseid: response.data || "",
      }));
    } catch (err) 
    {
      console.error("Error fetching case ID:", err);
      setFormData((prev) => ({
        ...prev,
        caseid: "",
      }));
    }
  }
  // For req_pers or loc or jobtype change — run validation
  if (name === "req_pers" || name === "loc" || name === "jobtype") {
    // Build a temporary formData to reflect the latest change
    const tempFormData = 
   {
      ...formData,
      [name]: value,
    };
    const newErrors = { ...errors };
    // Your validation logic
    const matchedRow = data.find(
      (row) =>
        row.Plant_code.slice(0, 4) === tempFormData.loc.slice(0, 4) &&
        row.Designation.trim() === tempFormData.jobtype.trim()
    );
    if (matchedRow) {
      const totalReq = parseInt(matchedRow.Total_Requirement || "0", 10);
      const enteredReq = parseInt(tempFormData.req_pers || "0", 10);
      if (enteredReq > totalReq) {
        newErrors.req_pers = `Only ${totalReq} position(s) allowed for this Job Title at selected Plant`;
      } else {
        // Clear error if validation passes
        delete newErrors.req_pers;
      }
    }
    else 
    {
      // No matching row — clear the error since no validation possible
      delete newErrors.req_pers;
    }
    setErrors(newErrors);
  }
  // Update jobRows for req_pers
  if (name === "req_pers") 
  {
    const count = parseInt(value);
    const baseCaseid = formData.caseid;
    if (count === 0 || isNaN(count)) 
    {
      setJobRows([]);
    } else {
      const rows = Array.from({ length: count }, (_, idx) => ({
        sno: idx + 1,
        jobTitle: formData.jobtype,
        requiredDate: "",
        childcaseid: `${baseCaseid}${String(idx + 1).padStart(2, "0")}`,
      }));
      setJobRows(rows);
    }
  }
  // Update jobRows for jobtype change
  if (name === "jobtype") 
  {
    setJobRows((prevRows) =>
      prevRows.map((row) => ({
        ...row,
        jobTitle: value,
      }))
    );
  }
};
  const handleDateChangeForRow = (index, dateValue) => 
  {
    setJobRows((prevRows) =>
      prevRows.map((row, idx) =>
        idx === index ? {...row,requiredDate:dateValue} : row
      )
    );
    // Clear job dates error if all dates are filled
    if (errors.jobDates) 
    {
      const allDatesFilled = jobRows.every((row, idx) => 
        idx === index ? dateValue !== "" : row.requiredDate !== ""
      );
      if (allDatesFilled) {
        setErrors(prev => {
          const newErrors = {...prev};
          delete newErrors.jobDates;
          return newErrors;
        });
      }
    }
  };
  // Validate the form
  const validateForm = () => {
  const newErrors = {};
  const requiredFields = [
    'loc', 'jobtype', 'department', 'qualf',
    'exyear', 'reportingto', 'req_pers', 'tecskill',
    'soft_skill', 'job_descp', 'remarks', 'hiringfor'
  ];
  requiredFields.forEach(field => {
    if (!formData[field] || formData[field].trim() === '') {
      newErrors[field] = `${field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} is required`;
    }
  });
  // ✅ Custom validation: Required only if hiringfor === "Replacement"
  if (formData.hiringfor === "Replacement" && (!formData.replaced_emp || formData.replaced_emp.trim() === '')) {
    newErrors.replaced_emp = 'Replacing Emp_Id is required';
  }
  // ✅ Email validation
  if (formData.rmail_id && !/\S+@\S+\.\S+/.test(formData.rmail_id)) {
    newErrors.rmail_id = 'Email address is invalid';
  }
  // ✅ Check job rows dates
  if (jobRows.length > 0) {
    let hasDateError = false;
    jobRows.forEach((row) => {
      if (!row.requiredDate) {
        hasDateError = true;
      }
    });
    if (hasDateError) 
    {
      newErrors.jobDates = 'Please Select dates for all job requirements';
    }
  }
  // ✅ New validation for Required Persons based on Plant + Designation from `data`
  const matchedRow = data.find(
    row => row.Plant_code.slice(0,4) === formData.loc.slice(0,4) && row.Designation.trim() === formData.jobtype.trim()
  );
  if (matchedRow) 
    {
    console.log(matchedRow);
    const totalReq = parseInt(matchedRow.Total_Requirement || "0", 10);
    console.log(totalReq);
    const enteredReq = parseInt(formData.req_pers || "0", 10);
    if (enteredReq > totalReq) 
    {
      newErrors.req_pers = `Only ${totalReq} position(s) allowed for this Job Title at selected Plant`;
    }
  }
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  setAttempted(true); // Mark that submission was attempted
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
  // Show confirmation modal before submission
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: 'Do you want to raise the Manpower request?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Yes, Submit',
    cancelButtonText: 'Cancel'
  });
  if (!result.isConfirmed) return; // User cancelled
  // Process job rows for submission
  const jobDetailsToSend = jobRows.map(row => 
  {
    const {sno,...rest} = row;
    return rest;
  });
  const payload = 
  {
    method: "POST",...formData,jobDetails: jobDetailsToSend,
  };
  try 
  {
      const response = await fetch("http://127.0.0.1:8000/api/man-power-store", 
    {
      method: "POST",
      headers: 
      {
        'Content-Type': "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${userToken.token}`,
      },
      body: JSON.stringify(payload)
    });
    let responseData = await response.json();
    if (responseData.success) 
    {
      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: 'ManPower Request Raised Successfully',
      });
      navigate('/participants');
    } 
    else 
    {
      Swal.fire({
        icon: 'error',
        title: 'Request Submission Failed',
        text: responseData.message || 'Something went wrong on the server.',
      });
    }
  } 
  catch (error) 
  {
    console.error("Error submitting form:", error);
    setModalType("error");
    setShowModal(true);
  }
};
const getFieldClass = (fieldName) => 
  {
  const baseInputClass = "form-input w-full px-3 py-1.5 text-sm border rounded focus:outline-none focus:ring-1";
  const baseSelectClass = "form-select w-full px-3 py-1.5 text-sm border rounded focus:outline-none focus:ring-1";
  const requiredFields = 
  [
    'loc', 'jobtype', 'department', 'qualf', 
    'exyear', 'reportingto', 'req_pers', 'tecskill', 
    'soft_skill', 'job_descp', 'remarks'
  ];
  const isReadOnly = ['requestor', 'rmail_id', 'caseid'].includes(fieldName);
  const hasError = (errors[fieldName] || (attempted && requiredFields.includes(fieldName) &&
      (!formData[fieldName] || formData[fieldName].trim() === ''))) && !isReadOnly;
  const baseClass = fieldName === 'loc' ? baseSelectClass : baseInputClass;
  if (hasError) 
  {
    return `${baseClass} border-red-500 focus:ring-red-500 bg-red-50`;
  }
  if (isReadOnly) 
  {
    return `${baseInputClass} bg-gray-100 border-gray-300 focus:ring-blue-500`;
  }
  return `${baseClass} border-gray-300 focus:ring-blue-500`;
};
  // Handle back navigation
  const handleBack = () => 
  {
    navigate(-1); // Goes back to the previous route
  };
return (
    <div className="max-w-full p-4 mx-auto mt-1 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow-lg page-container page-border-blue">
      {/* Header with Title and Back Button */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex justify-center flex-grow">
          <div className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
            <h1 >Manpower Requisition Form</h1>
          </div>
        </div>
        <button
          onClick={handleBack}
          className="text-white bg-gradient-to-br from-[#3D90D7] via-[#3D90D7] to-[#3D90D7] hover:bg-gradient-to-r hover:from-[#3D90D7] hover:to-[#d09693] rounded-full p-2 transition-all duration-200 hover:shadow-lg"
          title="Go Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
      </div>
      
      <div className="h-0.5 bg-blue-500 w-full mb-3"></div>
      <form onSubmit={handleSubmit} className="space-y-0.5" noValidate>
        {/* Card 1: Location, Case ID, Date, Requestor, Requestor Email */}
      <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100">
          {/* Row 1: Location / Case ID / Date */}
        <h1 className = "text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
          Basic Information:
        </h1>
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/4">
              <label className="block mb-1 font-medium text-blue-800 text-sm">
                Location <span className="text-red-600">*</span>
              </label>
                <select
                  name="loc"
                  value={formData.loc}
                  onChange={(e) => 
                    {
                      handleChange(e);
                      plantCodeemployees(e.target.value);
                    }}
                   className={getFieldClass("loc")}
                  >
                  <option value="">Select Plant</option>
                  {plantOptions.map((plant, idx) => (
                    <option key={idx} value={plant.PLANT}>
                      {plant.PLANT_NAME}
                    </option>
                  ))}
                </select>
                {attempted && errors.loc && (
                  <div className="mt-1 text-xs text-red-500">Please Select Plant Location</div>
                )}
            </div>
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 font-medium text-sm text-blue-800">
                  Case ID <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="caseid"
                  value={formData.caseid}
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
                    type    = "text"
                    name    = "requestor"
                    value   = {formData.requestor}
                    onChange= {handleChange}
                    readOnly
                    className={`${getFieldClass("requestor")} border-0 outline outline-[0.5px] outline-gray-300`}/>
              </div>
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Department</label>
                <input
                    type    = "text"
                    name    = "requestor"
                    value   = {formData.empDept}
                    onChange= {handleChange}
                    readOnly
                    className={`${getFieldClass("requestor")} border-0 outline outline-[0.5px] outline-gray-300`}/>
              </div>
              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Designation</label>
                <input
                  type="text"
                  name="rmail_id"
                  value={formData.empDesignation}
                  onChange={handleChange}
                  readOnly
                  className={getFieldClass("rmail_id")}
                />
              </div>

              <div className="w-full px-2 sm:w-1/4">
                <label className="block mb-1 text-blue-800 text-sm">Requestor Email</label>
                <input
                  type="email"
                  name="rmail_id"
                  value={formData.rmail_id}
                  onChange={handleChange}
                  readOnly
                  className={getFieldClass("rmail_id")}
                />
              </div>
          </div>
        </div>

        {/* Card 2: Department and Job Details */}
        <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100 !mb-4">
           <h1 className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
            Job Requisition Details:
            </h1>
          {/* Row 3: Email / Phone */}
          <div className       = "flex flex-wrap mb-4 -mx-2 mt-[18px]">
            <div className     = "w-full px-2 sm:w-1/5">
              <label className = "block mb-1 text-blue-800 text-sm">
                Requestor Department <span className="text-red-600">*</span>
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                className={getFieldClass("department")}>
                <option value="">Select Dept</option>
                {deptList.map((dept, idx) => (
                  <option key={idx} value={dept.DEPT}>
                     {dept.DEPT}
                  </option>
                ))}
              </select>
              {errors.department && attempted && 
              (
              <div className="mt-1 text-xs text-red-500">Please Select Department</div>
              )
              }
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Required for Job Title <span className="text-red-600">*</span>
              </label>
              <select
                name = "jobtype"
                value = {formData.jobtype}
                onChange={handleChange}
                className={getFieldClass("jobtype")}>
               <option value="">Select Job title</option>
                {desgList.map((desg, idx) => (
                  <option key={idx} value={desg.DESIG}>
                    {desg.DESIG}
                  </option>
                ))}
              </select>
              {
                errors.jobtype && attempted && (
                  <div className="mt-1 text-xs text-red-500">Please Select Job Title</div>
                )
              }
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">Employee Level </label>
              <select
                name="recruitmentcycle"
                value={formData.recruitmentcycle}
                onChange={handleChange}
                className={getFieldClass("recruitmentcycle")}>
                <option value="Senior Management">Senior Management </option>
                <option value="Middle Management">Middle Management </option>
                <option value="Junior Management">Junior Management </option>
              </select>
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Type of Employment{" "}
              </label>
              <select
                name="Position"
                value={formData.Position}
                onChange={handleChange}
                className={getFieldClass("Position")}
              >
                <option value="Regular">Regular</option>
                <option value="FTC">FTC</option>
              </select>
            </div>
             <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Qualification <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="qualf"
                value={formData.qualf}
                onChange={handleChange}
                className={getFieldClass("qualf")}
              />
              {
                errors.qualf && attempted && (
                  <div className="mt-1 text-xs text-red-500">Please Enter Qualification</div>
                )
              }
            </div>
          </div>
          
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Experience in Years <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="exyear"
                value={formData.exyear}
                onChange={handleChange}
                className={getFieldClass("exyear")}
              />
              {
              errors.exyear && attempted && (
                <div className="mt-1 text-xs text-red-500">Please Enter Experience In Years</div>
              )
              }
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">Hiring For </label>
              <select
                name="hiringfor"
                value={formData.hiringfor}
                onChange={handleChange}
                className={getFieldClass("hiringfor")}>
                <option value="New">New</option>
                <option value="Replacement">Replacement</option>
              </select>
            </div>

             <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">Replacing Emp_Id</label>
              <select
                name      = "replaced_emp"
                value     = {formData.replaced_emp}
                onChange  = {handleChange}
                disabled  = {formData.hiringfor !== "Replacement"} // Disable when not "Replacement"
                required  = {formData.hiringfor === "Replacement"}  // Required only when "Replacement"
                className = {getFieldClass("replaced_emp")}>
                <option value = "" >Select Replace Employee</option>
                {plantCodeEmps?.map((emp) => (
                  <option key={emp?.SNO} value={emp?.EMP_ID}>
                    {`${emp?.EMP_ID} - ${emp?.EMP_NAME}`}
                  </option>
                ))}
              </select>
              {errors.replaced_emp && attempted && (
                <div className="mt-1 text-xs text-red-500">{errors.replaced_emp}</div>
              )}
            </div>

            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Reporting To <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="reportingto"
                value={formData.reportingto}
                onChange={handleChange}
                className={getFieldClass("reportingto")}
              />
              {errors.reportingto && attempted && (
                <div className="mt-1 text-xs text-red-500">Please Enter Reporting To</div>
              )}
            </div>
            <div className="w-full px-2 sm:w-1/5">
              <label className="block mb-1 text-blue-800 text-sm">
                Required Persons <span className="text-red-600">*</span>
              </label>
              <select
                  name="req_pers"
                  value={formData.req_pers}
                  onChange={(e) => {
                    handleChange(e);
                    validateReqPers(e);
                  }}
                  className={getFieldClass("req_pers")}
                >
                  <option value="">Select Number</option>
                  <option value="0">-----Clear Grid---</option>
                  {Array.from({ length: 20 }, (_, i) => i + 1).map(num => (
                    <option key={num} value={num.toString()}>
                      {num}
                    </option>
                  ))}
                </select>
                {/* Error message */}
                {errors.req_pers && (
                  <div className="mt-1 text-xs text-red-500">
                    {typeof errors.req_pers === 'string'
                      ? errors.req_pers
                      : 'Please Select No. of Persons'}
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Card 3: Skills and Description */}
        <div className="bg-white rounded-xl shadow-xl p-5 mb-6 mt-3 border border-gray-100 !mb-4">
          <h1 className="text-black font-bold text-xl mb-4 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">
          Required Skills:
          </h1>
          {/* Row 4: Technical Skills / Soft Skills */}
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                 Technical Skills: <span className="text-red-600">*</span>
              </label>
              <textarea
                 name="tecskill"
                 id="tecskill"
                 value={formData.tecskill}
                 onChange={handleChange}
                 rows="2"
                 maxLength="500"
                 className={getFieldClass("tecskill")}></textarea>
                  {errors.tecskill && attempted && (
                    <div className="mt-1 text-xs text-red-500">Please Enter Technical Skills</div>
                  )}
            </div>

            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Soft Skills: <span className="text-red-600">*</span>
              </label>
              <textarea
                name="soft_skill"
                id="soft_skill"
                value={formData.soft_skill}
                onChange={handleChange}
                rows="2"
                maxLength="500"
                className = {getFieldClass("soft_skill")}></textarea>
                {errors.soft_skill && attempted && (
                  <div className="mt-1 text-xs text-red-500">Please Enter Soft Skills</div>
                )}
            </div>
          </div>

          {/*Job Descriptions/ Remarks*/}
          <div className="flex flex-wrap mb-4 -mx-2">
            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Job Description: <span className="text-red-600">*</span>
              </label>
              <textarea
                name="job_descp"
                id="job_descp"
                value={formData.job_descp}
               maxLength="500"
                onChange={handleChange}
                rows="2"
                className={getFieldClass("job_descp")}></textarea>
                {errors.job_descp && attempted && (
                  <div className="mt-1 text-xs text-red-500">Please Enter Job Description</div>
                )}
            </div>

            <div className="w-full px-2 sm:w-1/2">
              <label className="block mb-1 text-blue-800 text-sm">
                Comments: <span className="text-red-600">*</span>
              </label>
              <textarea
                name="remarks"
                id="remarks"
                value={formData.remarks}
                onChange={handleChange}
                rows="2"
                maxLength="500"
                className={getFieldClass("remarks")}
              ></textarea>
              {errors.remarks && attempted && (
                <div className="mt-1 text-xs text-red-500">Please Enter Comments</div>
              )}
            </div>
          </div>
        </div>

        {/* Job Details Table */}
      {jobRows.length>0 && (
          <div className="!mt-4 !mb-4">
            <h2 className="text-black font-bold text-xl !mb-3 px-4 py-2 rounded bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300">Job Details:</h2>
            <div className="overflow-x-auto rounded-lg shadow-md">
              <table className="min-w-full bg-white border border-gray-200 text-sm">
                <thead>
                  <tr className="bg-blue-600 text-white text-left">
                    <th className="border px-4 py-2">S.No</th>
                    <th className="border px-4 py-2">Job Title</th>
                    <th className="border px-4 py-2">Required Date *</th>
                    <th className="border px-4 py-2">Required Persons</th>
                  </tr>
                </thead>
                <tbody>
                  {jobRows.map((row,index) => (
                    <tr
                       key={row.childcaseid || index}
                       className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                      <td className="border px-4 py-2">{row.sno}</td>
                      <td className="border px-4 py-2">{row.jobTitle}</td>
                      <td className="border px-4 py-2">
                      <input
                          type="date"
                          value={row.requiredDate||''}
                          onChange={(e) => handleDateChangeForRow(index, e.target.value)}
                          className={`w-full text-sm px-2 py-1 rounded-md focus:outline-none focus:ring-1 ${
                            errors.jobDates && attempted && !row.requiredDate
                              ? 'border-red-500 ring-red-500'
                              : 'border-gray-300 ring-blue-500'
                          }`}
                          style={{height:'30px'}}/>
                      </td>
                      <td className="border px-4 py-2">{row.childcaseid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {errors.jobDates && attempted && (
              <div className="text-red-500 mt-2 text-sm">{errors.jobDates}</div>
            )}
          </div>
        )}
      {/* Submit Button */}
      <div className="flex justify-center mt-7">
        <button
          type="submit"
          className="px-6 py-2 font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
          Submit
        </button>
      </div>
      </form>
    </div>
  );
};

export default ManpowerForm;