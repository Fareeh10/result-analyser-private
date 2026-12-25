const year_selecter  = document.getElementById('year_selecter')
const batch_selecter = document.getElementById('batch_selecter')
const loadBatchBtn = document.getElementById('load-batch-btn')
const facultyTitle = document.querySelector(".faculty-title")
const dept = facultyTitle ? facultyTitle.dataset.dept : null;

let faculty_passPercentages;
let faculty_students;

if (!dept) {
    console.warn("facultyPage: missing .faculty-title data-dept; batch requests will be disabled.");
}

if (year_selecter && batch_selecter && loadBatchBtn) {
    year_selecter.addEventListener('change',async ()=>{

    loadBatchBtn.disabled = true;
    loadBatchBtn.style.backgroundColor = "rgb(150, 150, 150)";
    let batchDataDiv = document.getElementById('batch-data-div');
    batchDataDiv.innerHTML = `
        <div class="icon-div">
                    <i class="fa-solid fa-folder-open"></i>
                </div>
                <p style="font-weight:bold; color:gray;text-align: center;padding-inline:10px">Select both year of admission and batch to load batch data</p>
    `
    
    batchDataDiv.style.backgroundColor = "#FCFCFC"
    batchDataDiv.style.border = "1px solid"
    batchDataDiv.style.borderColor = "rgba(0, 0, 0, 0.251)"

    batch_selecter.disabled = false;
    batch_selecter.innerHTML = `<option value="" disabled selected>Select Batch</option>`;
    let selected_year = year_selecter.value;

    if (!dept) {
        alert("Unable to determine department. Please reload the faculty page.");
        return;
    }

    // call backend via fetch
    const response = await fetch(
        `/faculty/batches?dept=${dept}&year=${selected_year}`
    );

    const batches = await response.json();

    batches.forEach(batch => {
        const option = document.createElement("option");
        option.value = batch;
        option.textContent = batch;
        batch_selecter.appendChild(option);
    });
})


    batch_selecter.addEventListener('change',()=>{
        loadBatchBtn.disabled = false;
        loadBatchBtn.style.backgroundColor = "rgb(25, 193, 25)"
    })

    loadBatchBtn.addEventListener('click',async()=>{
    let batchDataDiv = document.getElementById('batch-data-div');
    batchDataDiv.innerHTML = ``//<span class="loader"></span>
    batchDataDiv.style.backgroundColor = "transparent"
    batchDataDiv.style.border = "0"

    let res = await fetch(`/faculty/batchData?dept=${dept}&year=${year_selecter.value}&batch=${batch_selecter.value}`);
    if (!res.ok) {
        alert("Failed to load batch data");
        throw new Error("Failed to fetch batch data");
    }
    let data = await res.json();
    let passPercentages = data.passPercentages;
    let semesters = [];
    for(let i of passPercentages){
        semesters.push("S"+i.semester)
    }

    if(semesters.length === 0){
        semesters.push("S1")
    }
    else{
        if(semesters.at(-1) !== "S8"){
            semesters.push("S"+(passPercentages.at(-1).semester + 1))
        }
    }
    
    let students = data.students;
    faculty_passPercentages = passPercentages;
    faculty_students = students;

    let html = ``;
    for(let i=0;i<8;i++){
        if(passPercentages[i] && passPercentages[i].percentage != null)
        {
            if((i+1)==9){
                html+=`
                <tr>
                    <td style="border-radius: 0px 0px 0px 10px;">S${passPercentages[i].semester}</td>
                    <td style="border-radius: 0px 0px 10px 0px;">${passPercentages[i].percentage}%</td>
                </tr>
            `
            }
            else{
                html+=`
                <tr>
                    <td>S${passPercentages[i].semester}</td>
                    <td>
                        <span class="percentage-badge" data-percentage="${passPercentages[i].percentage}">
                            ${passPercentages[i].percentage}%
                        </span>
                    </td>
                </tr>
            `
            }
        }
        else{
            if((i+1)==8){
                html+=`
                    <tr>
                        <td style="border-radius: 0px 0px 0px 10px;">S${i+1}</td>
                        <td style="border-radius: 0px 0px 10px 0px;">-</td>
                    </tr>
                `
            }
            else{
                html+=`
                    <tr>
                        <td>S${i+1}</td>
                        <td>-</td>
                    </tr>
                `
            }
        }
    }
 
    let semesterOptions = ``
    for (let i = 0; i < semesters.length; i++) {
        let selected = (i === semesters.length - 1) ? " selected" : "";
        semesterOptions += `<option value="${semesters[i]}"${selected}>${semesters[i]}</option>`;
    }
    
    //const lastSemesterNum = parseInt(semesters[semesters.length - 1].slice(1));
    // semesterOptions += `<option value="S${lastSemesterNum + 1}">S${lastSemesterNum + 1}</option>`;

    let last_semester = semesters.at(-1);

    const teacher_div_res = await fetch(`/faculty/getTeachers?dept=${dept}&year=${year_selecter.value}&batch=${batch_selecter.value}&semester=${last_semester}`);
    if (!teacher_div_res.ok) {
        alert("Failed to load teachers data");
        throw new Error("Failed to fetch batch data");
    }
    const data2 = await teacher_div_res.json();
    const subjects = data2.subjects;

    let teachersHtml = ``;
    if(subjects.length === 0){
        teachersHtml = `
            <div style="text-align:center; color:gray; padding:20px; font-weight:bold">
                No data available for this semester
            </div>
        `
    }
    else{
        subjects.forEach(sub => {
            teachersHtml+=`
                    <div class="teacher-card" data-code="${sub.subjectCode}" data-name="${sub.subjectName}" data-teachers="${sub.teacher}">
                            <div>
                            <h3>${sub.subjectCode}</h3>
                            <p>${sub.teacher}</p>
                            </div>
                            <div class="teacher-card-actions">
                                <div class="menu-wrapper">
                                    <i class="fa-solid fa-ellipsis-vertical menu-icon"></i>

                                    <div class="dropdown-menu">
                                        <div class="dropdown-item edit-item">
                                            <i class="fa-solid fa-pen"></i> Edit
                                        </div>
                                        
                                        <div class="dropdown-item delete-item">
                                            <i class="fa-solid fa-trash"></i> Delete
                                        </div>
                                    </div>
                                </div>
                            </div>
                    </div>

                `
        });
    }

    batchDataDiv.innerHTML = `
        <h2 style="margin-top: 0px;">${year_selecter.value} ${dept} - ${batch_selecter.value} Batch</h2>
        <div class="faculty-page-div">
            <div class="faculty-left-div">
                <div class="title-seprator">
                    <p class="bold" style="text-align: left; width:100%; margin:0px">Previous Semester Results</p>
                    <i id="edit-semester-btn" style="color: rgb(25, 193, 25);cursor:pointer; margin:0px" class="fa-solid fa-pen-to-square"></i>
                </div>
                <table id="semester-table">
                    <tr>
                        <th style="border-radius: 10px 0px 0px 0px;">Semester</th> 
                        <th style="border-radius: 0px 10px 0px 0px;">Pass Percentage</th> 
                    </tr>
                    ${html}

                </table>
            </div>

            <div class="faculty-right-div">
                <div class="bold title-seprator"><div style="display:flex;justify-content:start;align-items:center"><i class="fa-solid fa-users"></i> <p style="margin:0px">&nbsp Students Data</p></div></div>
                <p class="bold" style="text-align: left; width:100%;margin-bottom: 0px; margin-top: 7px;color:black">Update Students List</p>
                <p class="text-helper" style="text-align: left; margin-top: 5px;color: #6b7280;font-size: 15px;">Register No, Name (one student per line)</p>
                <div class="upload-dropzone" id="dropzone2">

                    <!-- EMPTY STATE -->
                    <div class="upload-empty">
                        <div class="upload-icon">
                        <i class="fa-regular fa-file-lines"></i>
                        </div>
                        <p class="dropPdf-text">Drop your CSV File here</p>
                        <p class="browse-text">or click to browse</p>
                    </div>

                    <!-- FILLED STATE -->
                    <div class="upload-filled">
                        <div class="success-icon">
                            <i class="fa-solid fa-check"></i>
                        </div>
                        <div class="file-info">
                            <p class="dropPdf-text file-text"></p>
                            <p class="browse-text file-kb"></p>
                        </div>
                        <button class="remove-btn">&times;</button>
                    </div>

                    <input type="file" id="csvFile" accept=".csv, text/csv" hidden />
                </div>
                <button id="update-students-list-btn">Update Students List</button>
                <button id="view-students-btn" style="margin-top:12px">View Students List</button>
            </div>
            </div>
        </div>
        <br><br>
        <div style="width:100%">
            <div class="title-seprator">
                <div style="display:flex;justify-content:start;align-items:center"><i class="fa-solid fa-chalkboard-user"></i> <p style="margin:0px">&nbsp <b>Teachers</b></p></div>
            </div>
        </div>

        <div class="teacher-div">

            <p class="bold" style="text-align: left; width:100%;color:black;  margin-bottom:12px; font-size: clamp(16px, 3vw, 20px);">Choose Semester</p>
            <!-- Action Buttons -->
            <div class="actions">
                <div class="select-wrapper faculty-select-wrapper teacher-select-wrapper" style="width: 100%;">
                <select name="semester-selector" id="semester-selector">
                        ${semesterOptions}
                    </select>
                    <i class="fa-solid fa-chevron-down"></i>
                </div>
                <button id="add-teacher-btn" class="faculty-green-btn">+ Add Teachers</button>
                
            </div>

            <p id="teacher-list-title" class="bold" style="text-align: center; width:100%;color:black; margin-top: 7px; margin-bottom:12px; font-size: clamp(16px, 3vw, 20px);">${last_semester} Teachers List</p>
            <div class="teacher-cards" id="teacher-cards">
                ${teachersHtml}
            </div>
        </div>
    `;

    batchDataDiv.style.height = "fit-content"
    applyBadgeColors()
    initCSVUpload()
    semesterSelectFunction();
})
}

// const container = document.getElementById('subjects-container');

// async function fetchSubjects(sem) {
//   const response = await fetch(`/faculty/getSubjects?dept=${dept}&semester=${sem}`);
//   const subjects_data = await response.json();
//   return subjects_data;
// }

// (async function getSubjects() {
//     const subjects_data = await fetchSubjects(1);

//     let subjects_html = '';

//     if (Array.isArray(subjects_data.subjects) && subjects_data.subjects.length === 0) {
//         container.innerHTML = `
//             <div style="text-align:center; padding:20px; color:gray">
//                 No subjects found
//             </div>
//         `;
//     }
//     else if (Array.isArray(subjects_data.subjects)) {
//         subjects_data.subjects.forEach(sub => {
//             subjects_html += `
//             <div class="subject-card"
//                 data-code="${sub.subjectCode}"
//                 data-name="${sub.subjectName}"
//                 data-credit="${sub.credit}"
//                 data-semester="${sub.semester}"
//                 data-scheme="${sub.scheme}">

//                 <div>
//                     <b>${sub.subjectCode}</b>
//                     <p>${sub.subjectName}</p>
//                     <p>Credits: ${sub.credit}, Scheme: ${sub.scheme}</p>
//                 </div>

//                 <div class="menu-wrapper">
//                     <i class="fa-solid fa-ellipsis-vertical menu-icon"></i>

                        
//                     <div class="dropdown-menu">
//                         <div class="dropdown-item edit-subject">
//                             <i class="fa-solid fa-pen"></i> Edit
//                         </div>
                                            
//                         <div class="dropdown-item delete-subject">
//                             <i class="fa-solid fa-trash"></i> Delete
//                         </div>
//                     </div>
//                 </div>

//             </div>`;
//         });

//         container.innerHTML = subjects_html;
//     }

//     document.getElementById('semester-select-wrapper').addEventListener('change', async function() {
//         const selectedSemester = document.getElementById('subject-selector').value;
//         console.log('Selected Semester:', selectedSemester); // Debug log
//         const subjects_data = await fetchSubjects(selectedSemester);

//         let subjects_html = '';

//         if (Array.isArray(subjects_data.subjects) && subjects_data.subjects.length === 0) {
//             container.innerHTML = `
//                 <div style="text-align:center; padding:20px; color:gray">
//                     No subjects found
//                 </div>
//             `;
//         }
//         else if (Array.isArray(subjects_data.subjects)) {
//             subjects_data.subjects.forEach(sub => {
//                 subjects_html += `
//                 <div class="subject-card"
//                     data-code="${sub.subjectCode}"
//                     data-name="${sub.subjectName}"
//                     data-credit="${sub.credit}"
//                     data-semester="${sub.semester}"
//                     data-scheme="${sub.scheme}">

//                     <div>
//                         <b>${sub.subjectCode}</b>
//                         <p>${sub.subjectName}</p>
//                         <p>Credits: ${sub.credit}, Scheme: ${sub.scheme}</p>
//                     </div>

//                     <div class="menu-wrapper">
//                         <i class="fa-solid fa-ellipsis-vertical menu-icon"></i>

                            
//                         <div class="dropdown-menu">
//                             <div class="dropdown-item edit-subject">
//                                 <i class="fa-solid fa-pen"></i> Edit
//                             </div>
                                                
//                             <div class="dropdown-item delete-subject">
//                                 <i class="fa-solid fa-trash"></i> Delete
//                             </div>
//                         </div>
//                     </div>

//                 </div>`;
//             });

//             container.innerHTML = subjects_html;
//         }
//     });
// })();

document.addEventListener('click', function(e){

    // checks if the clicked element is a .menu-icon or inside one. If so, icon will be that element; otherwise, null.
    const icon = e.target.closest('.menu-icon'); 

    if (icon) {
        e.stopPropagation(); //If a menu icon was clicked, stop the event from bubbling further. Child clicked Parent clicked

        // close all dropdowns first
        document.querySelectorAll('.dropdown-menu')
            .forEach(menu => menu.style.display = 'none');

        
        const wrapper = icon.closest('.menu-wrapper');
        const dropdown = wrapper ? wrapper.querySelector('.dropdown-menu') : null;

        // If there's a dropdown related to the clicked icon, toggle its visibility.
        if (dropdown) {
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
        }

        return;
    }

    // CLICK OUTSIDE → close menus
    document.querySelectorAll('.dropdown-menu')
        .forEach(menu => menu.style.display = 'none');

});

function semesterSelectFunction(){
    

    const select = document.getElementById('semester-selector')
    select.addEventListener('change', async() => {  
    
        const teacher_div_res = await fetch(`/faculty/getTeachers?dept=${dept}&year=${year_selecter.value}&batch=${batch_selecter.value}&semester=${select.value}`);
        if (!teacher_div_res.ok) {
            alert("Failed to load teachers data");
            throw new Error("Failed to fetch batch data");
        }

        document.getElementById("teacher-list-title").innerText = `${select.value} Teachers List`;
        const data2 = await teacher_div_res.json();
        const subjects = data2.subjects;
        let teachersHtml = ``;
        if(subjects.length === 0){
            teachersHtml = `
                <div style="text-align:center; color:gray; padding:20px; font-weight:bold">
                    No data available for this semester
                </div>
            `
        }
        else{
            subjects.forEach(sub => {
            teachersHtml+=`
                    <div class="teacher-card" data-code="${sub.subjectCode}" data-name="${sub.subjectName}" data-teachers="${sub.teacher}">
                            <div>
                            <h3>${sub.subjectCode}</h3>
                            <p>${sub.teacher}</p>
                            </div>
                            <div class="teacher-card-actions">
                                <div class="menu-wrapper">
                                    <i class="fa-solid fa-ellipsis-vertical menu-icon"></i>

                                    <div class="dropdown-menu">
                                        <div class="dropdown-item edit-item">
                                            <i class="fa-solid fa-pen"></i> Edit
                                        </div>
                                        
                                        <div class="dropdown-item delete-item">
                                            <i class="fa-solid fa-trash"></i> Delete
                                        </div>
                                    </div>
                                </div>
                            </div>
                    </div>

                `
            });
        }
        
        document.querySelector('.teacher-cards').innerHTML = teachersHtml;
        
    })

    const addTeacherBtn = document.getElementById('add-teacher-btn')
    addTeacherBtn.addEventListener('click',()=>{
        openAddTeacherModal()   
    })
}

document.addEventListener('click', handleTeacherActions);

async function handleTeacherActions(e) {

    // DELETE
    if (e.target.closest('.delete-item')) {

        const card = e.target.closest('.teacher-card');
        if (!card) return;

        const code = card.dataset.code;
        const teachers = card.dataset.teachers;

        const semester = document.getElementById('semester-selector').value;

        const res = await fetch('/faculty/deleteTeacher', {
            method: 'POST',
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                dept,
                year: year_selecter.value,
                batch: batch_selecter.value,
                semester,
                code,
                teachers
            })
        });

        const data = await res.json();
        console.log(data)

        if (data.success) {
            rerenderTeacherDiv();
        } else {
            alert("Failed to delete teacher");
        }
    }

    // EDIT
    if (e.target.closest('.edit-item')) {
        const card = e.target.closest('.teacher-card');
        if (!card) return;

        const code = card.dataset.code;
        const teachers = card.dataset.teachers;

        openEditTeacherModal(code, teachers);
    }
}

function openEditTeacherModal(code, teachers){
    // Similar to openAddTeacherModal but pre-fill the fields with existing data and on submit, call a different API endpoint to update the teacher info.
    const editOverlay = document.getElementById('edit-teachers-overlay')
    
    editOverlay.style.display = "flex";
    const editModal = document.getElementById('edit-teacher-modal')
    editModal.classList.remove('hidden');

    window.onclick = function(event) {
    if (event.target == editOverlay) {
            editOverlay.style.display = "none";
            editModal.classList.add('hidden');
        }
    }

    document.getElementById('edit-teacher-subject-code').value = code;
    document.getElementById('edit-teachers-names').value = teachers;
    
    document.getElementById('close-edit-teacher-btn').onclick = () => {
        editOverlay.style.display = "none";
        editModal.classList.add('hidden');
    };
    
    const editTeacherBtn = document.getElementById('edit-teacher-btn')
    editTeacherBtn.onclick = async () => {

        const newSubjectCode = document.getElementById('edit-teacher-subject-code').value.trim().toUpperCase();
        const newTeachers = document.getElementById('edit-teachers-names').value.trim();

        console.log(newSubjectCode, newTeachers)

        const semester = document.getElementById('semester-selector').value;
        
        if(teachers === newTeachers && code === newSubjectCode){
            editModal.classList.add('hidden');
            editOverlay.style.display = "none";
            return;
        }

        const res = await fetch(`/faculty/editTeacher`,{
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                code,
                teachers,
                semester,
                dept,
                year: year_selecter.value,
                batch: batch_selecter.value,
                newSubjectCode,
                newTeachers
            })
        })

        let data;
        try {
            data = await res.json();
        } catch (err) {
            const text = await res.text().catch(() => null);
            console.error('Invalid JSON response from /faculty/editTeacher', text, err);
            alert('Server returned an unexpected response. Check console for details.');
            return;
        }

        if (!res.ok) {
            console.error('Edit teacher failed', data);
            alert(data?.error || 'Failed to edit teacher');
            return;
        }

        if(data.success){
            editModal.classList.add('hidden');
            editOverlay.style.display = "none";
            rerenderTeacherDiv();
        }
        else{
            alert("Failed to edit teacher");
        }
        
    }
}
async function rerenderTeacherDiv(){

    console.log('C1')
    let semester = document.getElementById('semester-selector').value;
    const teacher_div_res = await fetch(`/faculty/getTeachers?dept=${dept}&year=${year_selecter.value}&batch=${batch_selecter.value}&semester=${semester}`);

    const data2 = await teacher_div_res.json();
    const subjects = data2.subjects;
    console.log(subjects)
    let teachersHtml = ``;
    if(subjects.length === 0){
        teachersHtml = `
            <div style="text-align:center; color:gray; padding:20px; font-weight:bold">
                No data available for this semester
            </div>
        `
    }
    else{
        subjects.forEach(sub => {
            teachersHtml+=`
                    <div class="teacher-card" data-code="${sub.subjectCode}" data-name="${sub.subjectName}" data-teachers="${sub.teacher}">
                            <div>
                            <h3>${sub.subjectCode}</h3>
                            <p>${sub.teacher}</p>
                            </div>
                            <div class="teacher-card-actions">
                                <div class="menu-wrapper">
                                    <i class="fa-solid fa-ellipsis-vertical menu-icon"></i>

                                    <div class="dropdown-menu">
                                        <div class="dropdown-item edit-item">
                                            <i class="fa-solid fa-pen"></i> Edit
                                        </div>
                                        
                                        <div class="dropdown-item delete-item">
                                            <i class="fa-solid fa-trash"></i> Delete
                                        </div>
                                    </div>
                                </div>
                            </div>
                    </div>

                `
        });
    }
    document.getElementById('teacher-cards').innerHTML = teachersHtml;
    
}




function openAddTeacherModal(){
    const teacherOverlay = document.getElementById('teachers-overlay')
    
    teacherOverlay.style.display = "flex";
    const teacherModal = document.getElementById('add-teacher-modal')
    teacherModal.classList.remove('hidden');

    window.onclick = function(event) {
    if (event.target == teacherOverlay) {
            teacherOverlay.style.display = "none";
            teacherModal.classList.add('hidden');
        }
    }

    const submitTeacherBtn = document.getElementById('submit-teacher-btn')
    submitTeacherBtn.onclick = async () => {
    
        const subjectCode = document.getElementById('teacher-subject-code').value.trim().toUpperCase();
        const facultyNames = document.getElementById('teachers-names').value.trim();
        const semester = document.getElementById('semester-selector').value;

        if(!subjectCode || !facultyNames || !semester){
            alert("Please fill all the fields");
            return;
        }

        const res = await fetch(`/faculty/addTeacher`,{
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                subjectCode,
                facultyNames,
                semester,
                dept,
                year: year_selecter.value,
                batch: batch_selecter.value
            })
        })

        if(res.ok){
            document.getElementById('teacher-subject-code').value = '';
            document.getElementById('teachers-names').value = '';
            showToast("Teacher added successfully");
            rerenderTeacherDiv()
        }
        else{
            alert("Failed to add teacher");
        }
        
    }

    document.getElementById('close-teacher-modal').onclick = () =>{
        document.getElementById('add-teacher-modal').classList.add('hidden');
        document.getElementById("teachers-overlay").style.display = "none";
    };
    
    document.getElementById('close-teacher-btn').onclick = () => {
        document.getElementById('add-teacher-modal').classList.add('hidden');
        document.getElementById("teachers-overlay").style.display = "none";
    };
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function applyBadgeColors() {
    document.querySelectorAll('.percentage-badge').forEach(badge => {
        const value = parseFloat(badge.dataset.percentage);

        if (value > 75) {
            badge.classList.add('badge-green');
        } else if (value >= 50) {
            badge.classList.add('badge-orange');
        } else {
            badge.classList.add('badge-red');
        }
    });
}

function initCSVUpload(){

    const csv_field = document.getElementById("csvFile");
    const dropzone2 = document.getElementById("dropzone2");

    if(!csv_field || !dropzone2) return;

    const fileText2 =  dropzone2.querySelector(".file-text");
    const fileSize2 = dropzone2.querySelector(".file-kb");
    const uploadFilled2 = dropzone2.querySelector(".upload-filled");
    const uploadEmpty2 = dropzone2.querySelector(".upload-empty");
    const removeBtn2 = dropzone2.querySelector(".remove-btn");
    const updateBtn = document.getElementById("update-students-list-btn")

    dropzone2.addEventListener("click", () => csv_field.click());

    dropzone2.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone2.classList.add("dragover");
    });

    dropzone2.addEventListener("dragleave", () => {
        dropzone2.classList.remove("dragover");
    });

    dropzone2.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone2.classList.remove("dragover");

        if (e.dataTransfer.files.length) {
            csv_field.files = e.dataTransfer.files;
            csv_field.dispatchEvent(new Event('change'));
        }
    });

    csv_field.addEventListener("change", () => {
        if (csv_field.files.length) {
            dropzone2.classList.add("success");
            fileText2.textContent = csv_field.files[0].name;
            fileSize2.textContent = (csv_field.files[0].size / 1024).toFixed(2) + " KB";
            uploadFilled2.style.display = "flex";
            uploadEmpty2.style.display = "none";
        }
    });

    removeBtn2.addEventListener("click",(e) => {
        e.stopPropagation();
        csv_field.value = "";
        fileText2.textContent = "";
        fileSize2.textContent = "";
        dropzone2.classList.remove("success");
        uploadFilled2.style.display = "none";
        uploadEmpty2.style.display = "block";
    });

    updateBtn.addEventListener('click', async () => {

        if (!csv_field.files.length) {
            alert("Please upload a CSV file");
            return;
        }

        const csvFile = csv_field.files[0];

        // Proper way to read file in browser
        const csvContent = await csvFile.text();

        let students = [];

        const rows = csvContent.split('\n');

        for (let i of rows) {

            if (i.trim() === '') continue;

            const parts = i.split(',');

            if (parts.length < 2) {
                alert("Row with missing details found");
                return;
            }

            let regNo = parts[0].trim(); // Remove any spaces in registration number
            const name = parts[1].trim();

            regNo = regNo.replace(/\s/g, ''); // Remove any spaces in registration number

            const regNoRegex = /^[A-Z]{2,4}\d{2}[A-Z]{2}\d{3}$/;
            if (!regNoRegex.test(regNo)) {
                alert(`Invalid registration number format: ${regNo}`);
                return;
            }

            const nameRegex = /^[A-Za-z\s]+$/;
            if (!nameRegex.test(name)) {
                alert(`Invalid characters in the name : ${name}`);
                return;
            }

            students.push({ reg: regNo, name: name });
        }

        const res = await fetch('/faculty/updateStudentsList', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                dept,
                year: year_selecter.value,
                batch: batch_selecter.value,
                students
            })
        });

        if (!res.ok) {
            alert(data.error || "Failed to update students list");
        } else {
            alert("Students list updated successfully");
            removeBtn2.click();
        }
    });
}

document.addEventListener('click', async (e) => {

    if(e.target.id === 'view-students-btn'){
        openStudentsModal();
    }

});

async function openStudentsModal(){

    const res = await fetch(`/faculty/getStudents?dept=${dept}&year=${year_selecter.value}&batch=${batch_selecter.value}`);
    const data = await res.json();

    if(!res.ok){
        alert(data.error || "Failed to load students");
        return;
    }

    renderStudents(data.students, true);

    document.getElementById('close-students-modal').onclick = () =>{
        document.getElementById('students-modal').classList.add('hidden');
        document.getElementById("students-overlay").style.display = "none";
    };

    document.getElementById("students-overlay").style.display = "flex";
    document.getElementById('students-modal').classList.remove('hidden');
}

let allStudents = [];

function renderStudents(students, isInitial=false){

    if(isInitial) {
        allStudents = students; // store only once
    }

    const body = document.getElementById('students-table-body');
    const count = document.getElementById('student-count');

    body.innerHTML = '';

    for(const s of students){
        body.innerHTML += `
            <tr>
                <td>${s.reg}</td>
                <td>${s.name}</td>
            </tr>
        `;
    }

    count.textContent = `${students.length} students`;
}


document.getElementById('student-search').addEventListener('input', (e)=>{

    const q = e.target.value.trim().toLowerCase();

    if(q === ''){
        renderStudents(allStudents);
        return;
    }

    const filtered = allStudents.filter(s =>
        s.reg.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
    );

    renderStudents(filtered);
});

//--------------------------------------//

document.addEventListener('click', (e) => {
    if (e.target.id === 'edit-semester-btn') {

        openSemesterModal();
    }
});


const semesterModal = document.getElementById('semester-modal')

function openSemesterModal(){

    semesterModal.style.display = "flex";

    window.onclick = function(event) {
    if (event.target == semesterModal) {
            semesterModal.style.display = "none";
        }
    }
    const select = document.getElementById('semester-select');
    select.innerHTML = ``;
    // select.innerHTML = `
    //     <option value="1">S1</option>
    //     <option value="2">S2</option>
    //     <option value="3">S3</option>
    //     <option value="4">S4</option>
    //     <option value="5">S5</option>
    //     <option value="6">S6</option>
    //     <option value="7">S7</option>
    //     <option value="8">S8</option>
    // `;

    console.log(faculty_passPercentages)
    let count = 0;
    for(let i=0;i<8;i++){
        const option = document.createElement('option');
        if(faculty_passPercentages[i].percentage !== null)
        {
            option.value = i+1;
            option.textContent = "S" + (i+1);
            select.appendChild(option);
            count++;
        }
        else{
            option.value = i+1;
            option.textContent = "S" + (i+1);
            select.appendChild(option);
            count++;
            break;
        }
    }

    if(count==0){
        const option = document.createElement('option');
        option.value = 1;
        option.textContent = "S1";
        select.appendChild(option);
    }

    loadSemesterData(1);

    select.onchange = () => loadSemesterData(select.value);

    semesterModal.classList.remove('hidden');
}

function loadSemesterData(sem){

    const percentageInput = document.getElementById('semester-percentage');

    const data = faculty_passPercentages.find(s => s.semester == sem);

    percentageInput.value = data ? data.percentage : '';
}

document.getElementById('close-sem-modal').onclick = () => {
    document.getElementById('semester-percentage').value = '';
    semesterModal.style.display = "none";
};

document.getElementById('save-semester').onclick = async () => {

    const sem = document.getElementById('semester-select').value;
    const percentage = document.getElementById('semester-percentage').value;

    const percentageValue = percentage.trim();

    // Check numeric format
    const percentageRegex = /^\d+(\.\d+)?$/;
    if (!percentageRegex.test(percentageValue)) {
        alert("Percentage must be a valid number");
        return;
    }

    // Convert and check range
    const num = parseFloat(percentageValue);
    if (num < 0 || num > 100) {
        alert("Invalid percentage");
        return;
    }

    const res = await fetch('/faculty/updateSemester', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
            dept,
            year: year_selecter.value,
            batch: batch_selecter.value,
            semester: sem,
            percentage,
        })
    });

    const responseData = await res.json();
    if (!res.ok) {
        alert(responseData.error || "Failed to update semester");
        return;
    }
    
    document.getElementById('semester-percentage').value = '';

    semesterModal.style.display = "none";

    // Update locally without refetching
    let data = faculty_passPercentages.find(s => s.semester == sem);
    if (data) {
        data.percentage = percentage;
    }

    // Update the table
    const table = document.getElementById('semester-table');
    const rows = table.querySelectorAll('tr');

    for (let i = 1; i < rows.length; i++) {
        const cells = rows[i].querySelectorAll('td');
        if (cells[0].textContent === "S"+sem) {
            cells[1].innerHTML = `<span class="percentage-badge" data-percentage="${percentage}">${percentage}%</span>`;
            applyBadgeColors();
            break;
        }
    }
};


const year_modal_overlay = document.getElementById('year-overlay')
const modal_batches_field = document.getElementById('modal_batches_field');
const modal_students_field = document.getElementById('modal_students_field');

const addYearBtn = document.getElementById('add-year-btn')
addYearBtn.addEventListener('click',()=>{
  year_modal_overlay.style.display = "flex";

  window.onclick = function(event) {
  if (event.target == year_modal_overlay) {
        year_modal_overlay.style.display = "none";
        confirmAddYearButton.style.display = "none";
        cancelAddYearButton.style.display = "none";
        submitNewYearBtn.style.display = "block";
        modal_batches_field.value = 1;
        modal_students_field.value = 0;
    }
  }
})

const submitNewYearBtn = document.getElementById('submit-new-year-btn')
const confirmAddYearButton = document.getElementById('confirm-Year-btn')
const cancelAddYearButton = document.getElementById('cancel-Year-btn')

submitNewYearBtn.addEventListener('click', async () => {
    confirmAddYearButton.style.display = "block";
    cancelAddYearButton.style.display = "block";
    submitNewYearBtn.style.display = "none";
});

confirmAddYearButton.addEventListener('click',async ()=>{
    const batches = Number(modal_batches_field.value);
    const students = Number(modal_students_field.value);
 
    const response = await fetch(
        `/faculty/addYear?dept=${dept}&students=${students}&batches=${batches}`
    );

    const result = await response.json();

    year_modal_overlay.style.display = "none";
    confirmAddYearButton.style.display = "none";
    cancelAddYearButton.style.display = "none";
    submitNewYearBtn.style.display = "block";
    modal_batches_field.value = 1;
    modal_students_field.value = 0;
    location.reload();
})

cancelAddYearButton.addEventListener('click',()=>{
    year_modal_overlay.style.display = 'none';
    confirmAddYearButton.style.display = "none";
    cancelAddYearButton.style.display = "none";
    submitNewYearBtn.style.display = "block";
    modal_batches_field.value = 1;
    modal_students_field.value = 0;
})

const closeBtn = document.getElementById('close-btn');

closeBtn.addEventListener('click',()=>{
    year_modal_overlay.style.display = 'none';
    confirmAddYearButton.style.display = "none";
    cancelAddYearButton.style.display = "none";
    submitNewYearBtn.style.display = "block";
    modal_batches_field.value = 1;
    modal_students_field.value = 0;
})

