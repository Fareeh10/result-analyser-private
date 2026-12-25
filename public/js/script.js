// --------------------drop zone logic----------------------
const section = document.getElementById('main-section');
const pdf_field = document.getElementById("inputFile");
const dashboard = document.getElementById("dashboard");
const dropzone = document.getElementById("dropzone");
const fileText =  document.querySelector(".file-text");
const fileSize = document.querySelector(".file-kb");
const uploadFilled = document.querySelector(".upload-filled");
const uploadEmpty = document.querySelector(".upload-empty");
const removeBtn = document.querySelector(".remove-btn");
const btn = document.getElementById('generate-btn')

const formDiv = document.getElementById("form");
const resultsDiv = document.getElementById("results");
const analyticsBtn = document.getElementById('analyticsBtn')

if(dropzone && pdf_field){
    dropzone.addEventListener("click", () => pdf_field.click());

    dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
    });

    dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
    });

    dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");

        if (e.dataTransfer.files.length) {
        pdf_field.files = e.dataTransfer.files;
        }
    });

    pdf_field.addEventListener("change", () => {
        if (pdf_field.files.length) {
            btn.disabled = false;
            document.getElementById("dropzone").classList.add("success");
            fileText.innerHTML = pdf_field.files[0].name
            fileSize.innerHTML = (pdf_field.files[0].size / 1024).toFixed(2) + " KB"
            uploadFilled.style.display = "flex";
            uploadEmpty.style.display = "none";  
        }
    });

    removeBtn.addEventListener("click",(e) => {
        e.stopPropagation();
        pdf_field.value = "";
        fileText.innerHTML = ""
        fileSize.innerHTML = ""
        document.getElementById("dropzone").classList.remove("success");
        uploadFilled.style.display = "none";
        uploadEmpty.style.display = "block";  
    })
}


//----------------selection logic-------------------

const year_select = document.getElementById("year-select");
const batch_select = document.getElementById("batch-select");

if(year_select){
    year_select.addEventListener('change',async()=>{
 
        let year = year_select.value;

        //fetching batches for the selected year from server
        const response =  await fetch(`/get-batches?year=${year}`,{
            method: "GET"
        });

        if(!response.ok) {
            alert("Failed to fetch batches for the selected year.");
            return;
        }

        const batches = await response.json();
        console.log(batches)

        //clearing previous options
        batch_select.innerHTML = '<option value="" disabled selected hidden>Select Batch</option>';

        //adding new options
        batches.forEach(batch=>{
            const option = document.createElement("option");
            option.value = batch;
            option.textContent = batch;
            batch_select.appendChild(option);
        });

        batch_select.disabled = false; //enabling the batch select dropdown
    });

    batch_select.addEventListener('change',()=>{
        if(batch_select.value && year_select.value){
            btn.disabled = false; //enabling the generate button when both year and batch are selected
        }
    })


    btn.addEventListener('click',()=>{

        //checking if the files are uploaded
        if(!pdf_field.files[0]){
            alert("Please Choose a File");
            return;
        }

        let year = year_select.value; 
        let batch = batch_select.value;

        if(!year || !batch){
            alert("Please select both Year and Batch");
            return;
        }

        //Obtaining the pdf and csv file and adding it to a formData variable
        const formData = new FormData(); //created empty formdata - FormData lets you collect key-value pairs representing form fields and their values, similar to how a form submits data traditionally, but with JavaScript control.    
        formData.append("pdfFile",pdf_field.files[0]); //add a key pdfFile having the selcted file as value
        formData.append("year",year);
        formData.append("batch",batch)

        btn.disabled = true;
        analyticsBtn.style.display = 'block';

        fetch('/result', {
            method: "POST",
            body: formData
        })
        .then(res => {
            if (!res.ok) {
                alert("Failed to generate PDF. Please verify the selected year and batch are correct and try again.");
                throw new Error("Failed to generate PDF");
            }
            return res.blob(); // reading as binary
        })
        .then(blob => {
            const url = window.URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = url;
            a.download = "KTU_Results.zip";  
            document.body.appendChild(a);
            a.click();
            a.remove();

            window.URL.revokeObjectURL(url);
        })
    })
}

const hamburgerBtn = document.getElementById("hamburger-btn")
const nav = document.getElementById("navbar")
const navLinks = document.getElementById(".nav-link")
const header_overlay = document.querySelector(".header-overlay")
hamburgerBtn.addEventListener('click',()=>{
    nav.style.display = 'flex';
    header_overlay.style.display = 'block';
})

header_overlay.addEventListener('click',()=>{
    nav.style.display = 'none';
    header_overlay.style.display = 'none';
})

const closeBtn2 = document.getElementById("close-btn2")
closeBtn2.addEventListener('click',()=>{
    nav.style.display = 'none';
    header_overlay.style.display = 'none';
})

if(navLinks){
    navLinks.addEventListener('click',() => closeBtn2.click())
}

if(analyticsBtn){
    analyticsBtn.addEventListener('click',()=>{    
        section.classList.add("fade-out");

        // After fade completes
        setTimeout(() => {
            section.style.display = "none";
            dashboard.style.display = "block";
            dashboard.classList.add("fade-in");
        }, 600); 

        fetch('/analytics',{
            method: "GET"
        }).then(res=>{
            if(!res.ok) throw new Error("Failed to load Analytics Dashboard");
            return res.json(); 
        })
        .then(analyticsData=>{
            createAnalyticsPage(analyticsData);
        })
    });
}

/*
res.ok is a boolean:
true → HTTP status is in the range 200–299
false → Any other status (404, 500, 401, etc.)
*/

let gradevalues;
let gradeCounts_values;
let gradesCount;
let courseCodes;
let passPercentages;
let sortedSubjects =[];
let passCounts = [];
let failCounts = [];

async function createAnalyticsPage(analyticsData){
    if (!analyticsData || !Array.isArray(analyticsData.subjects) || analyticsData.subjects.length === 0) {
        console.error("Analytics data missing or malformed", analyticsData);
        const dashboard = document.getElementById("dashboard");
        if (dashboard) {
            dashboard.innerHTML = '<p class="error">Unable to load analytics data. Please retry or generate results again.</p>';
        }
        return;
    }

    let optionsHtml = '';
    let subjects = analyticsData.subjects;
    let students = analyticsData.studentMap ? Object.values(analyticsData.studentMap) : [];
    courseCodes = [];
    passPercentages = [];

    sortedSubjects = await sortSubjectsByPassPercentage(
      analyticsData.subjects,
      analyticsData.resultAnalysis
    );

    // dropdown options (keep original order for subject selection)
    subjects.forEach(subject => {
      optionsHtml += `<option value="${subject.courseCode}">${subject.courseCode} – ${subject.courseName}</option>`;
    });

    // chart data (sorted best → worst)
    sortedSubjects.forEach(item => {
      courseCodes.push(`${item.code} – ${item.name}`);
      passPercentages.push(item.passPercentage);
      passCounts.push(item.passCounts);
      failCounts.push(item.failCounts);
    });

    for(let i of sortedSubjects){
        passCounts.push(i.passCounts);
        failCounts.push(i.failCounts);
    }

    const selectedSubject = subjects[0].courseCode; 
    subjectGrades = calculateGradeDistribution(subjects,students);
    gradevalues = convertToArrayValues(subjectGrades,selectedSubject);
    const gradeCounts = calculateGradeCount(subjectGrades);
    gradeCounts_values = convertToArrayValues2(gradeCounts);

    console.log(analyticsData.batch_name)
    console.log(analyticsData.overallPassPercentage)
    let html = 
    `
    <br><br>
    <h2 class="title">Result Analytics</h2>
    <p class="sub-title">${analyticsData.semester} – ${analyticsData.batch_name} | KTU Examination</p><br><br>

    <div class="summary-cards-container">
        <div class="summary-card">
            <h2><i class="fa-solid fa-users"></i>&nbsp Total Students</h2>
            <h2>${analyticsData.students_count}</h2>
        </div>
            
        <div class="summary-card">
            <h2><i class="fa-solid fa-users"></i>&nbsp Students Passed</h2>
            <h2>${analyticsData.passedAllSubjects_Count}</h2>
        </div>

        <div class="summary-card">
            <h2>&nbsp Pass Percentage</h2>
            <h2>${analyticsData.total_Semester_Passpercentage}%</h2>
        </div>

        <div class="summary-card">
            <h2></i>&nbsp Overall Percentage</h2>
            <h2>${analyticsData.overallPassPercentage}%</h2>
        </div>
    </div>

    <br><br>

    <div class="chart-card">
        <h3>Subject-wise Grade Distribution</h3>
        <select id="selectSub">
            ${optionsHtml}
        </select>

        <br><br>

        <canvas id="gradechart1"></canvas>
    </div>

    <br><br>
    <div class="chart-card">
        <h3>Pass/Fail Distribution (Across All Subjects)</h3>
        <canvas id="passFailStacked"></canvas>
    </div>

    <br><br>
    
    <div class="chart-card">
        <h3>Subject-wise Pass Percentage</h3>
        <canvas id="gradeChart2"></canvas>
    </div>

    

    <br><br>
    <br><br>
    `
    document.getElementById("dashboard").innerHTML = html;

    /*
    <div class="chart-card">
        <h3>Overall Grade Achievements (Across All Subjects)</h3>
        <canvas id="gradeChart3"></canvas>
    </div>
     */


    setTimeout(() => {
        const ctx = document.getElementById('gradechart1').getContext('2d');

        const gradechart1 = new Chart(ctx, {
            type: 'bar',
            data: {
            labels: ['S','A+','A','B+','B','C+','C','D','P','F'],
            datasets: [{
                label: "Number of students",
                data: gradevalues,
                backgroundColor: [
                '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd',
                '#93c5fd',   '#e8cb0fea', '#e8cb0fea',
                '#fb923c', '#fb923c', '#ef4444'
                ]
            }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        let MAX_LABEL_LENGTH = 40;
        const ctx2 = document.getElementById('gradeChart2').getContext('2d');

        const gradeChart2 = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: courseCodes,
            datasets: [{
            label: 'Pass Percentage ',
            data: passPercentages, 
            backgroundColor: [
                '#1de252ff'
            ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
            legend: { display: false }
            },
            indexAxis: 'y',
            scales: {
            x: {
                beginAtZero: true,
                title: {
                display: true,
                text: 'Pass Percentage (%)'
                }
            },
            y: {
            ticks: {
            callback: function (value) {
                const label = this.getLabelForValue(value);

                if (label.length > MAX_LABEL_LENGTH) {
                return label.substring(0, MAX_LABEL_LENGTH) + '…';
                }
                return label;
            }
            }
        },
            }
        }
        });

        // const ctx3 = document.getElementById('gradeChart3').getContext('2d');

        // const gradeChart3 = new Chart(ctx3, {
        // type: 'bar',
        // data: {
        //     labels: ['S','A+','A','B+','B','C+','C','D','P','F'],
        //     datasets: [{
        //     label: 'Quanity',
        //     data: gradeCounts_values, 
        //     backgroundColor: [
        //         '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd',
        //         '#93c5fd', '#f2ee09bb', '#f2ee09bb',
        //         '#fb923c', '#fb923c', '#ef4444'
        //     ]
        //     }]
        // },
        // options: {
        //     responsive: true,
        //     plugins: {
        //     legend: { display: false }
        //     },
        //     scales: {
        //         y: {
        //             beginAtZero: true,
        //             title: {
        //             display: true,
        //             text: 'Quantity'
        //             },
        //             ticks: {
        //             callback: function (value) {
        //                     const label = this.getLabelForValue(value);

        //                     if (label.length > MAX_LABEL_LENGTH) {
        //                     return label.substring(0, MAX_LABEL_LENGTH) + '…';
        //                     }
        //                     return label;
        //                 }
        //             }
        //         }
        //     }
        // }});

        const ctx4 = document.getElementById('passFailStacked').getContext('2d');
        const passFailChart = new Chart(ctx4, {
            type: "bar",
            data: {
                labels: courseCodes,
                datasets: [
                {
                    label: "Pass",
                    data: passCounts,
                    backgroundColor: "#1de252ff"
                },
                {
                    label: "Fail",
                    data: failCounts,
                    backgroundColor: "#ef4444"
                }
                ]
            },
            options: {
                responsive: true,
                indexAxis: "y",   // horizontal
                plugins: {
                legend: { position: "bottom" }
                },
                scales: {
                x: {
                    stacked: true,
                    beginAtZero: true
                },
                y: {
                    stacked: true
                }
                }
            }
            });

            document.getElementById("selectSub").addEventListener("change", (e) => {
            const newSubject = e.target.value;

            const newValues = convertToArrayValues(subjectGrades, newSubject);

            gradechart1.data.datasets[0].data = newValues;
            gradechart1.update();
        });
    },700);
}

const GRADES = [
  'S', 'A+', 'A', 'B+', 'B',
  'C+', 'C', 'D', 'P', 'F','FE','Absent'
];

function convertToArrayValues(gradesCount, selectedSubject) {

  const subjectGrades = gradesCount[selectedSubject];
  const values = [];

  for (let grade of GRADES) {
    if (subjectGrades[grade] !== undefined) {
      values.push(subjectGrades[grade]);
    } else {
      values.push(0);
    }
  }

  return values;
}

function convertToArrayValues2(gradesCount) {
  const values = [];
  for (let grade of GRADES) {
    values.push(gradesCount[grade] || 0);
  }

  return values;
}

function calculateGradeDistribution(subjects,students){

    let gradesCount = {};
    const ALL_GRADES = ['S','A+','A','B+','B','C+','C','D','P','F','FE','Absent'];
    subjects.forEach((subject)=>{
        let courseCode = subject.courseCode;

        gradesCount[courseCode] = {};
        ALL_GRADES.forEach(grade=>{
            gradesCount[courseCode][grade] = 0;
        })

        students.forEach((student)=>{
            let grade = student.grades[courseCode];
            if(grade){
                switch(grade){
                    case 'S':
                        gradesCount[courseCode]['S'] = (gradesCount[courseCode]['S'] || 0) + 1;
                        break;
                    case 'A+':
                        gradesCount[courseCode]['A+'] = (gradesCount[courseCode]['A+'] || 0) + 1;
                        break;
                    case 'A':
                        gradesCount[courseCode]['A'] = (gradesCount[courseCode]['A'] || 0) + 1;
                        break;
                    case 'B+':
                        gradesCount[courseCode]['B+'] = (gradesCount[courseCode]['B+'] || 0) + 1;
                        break;
                    case 'B':
                        gradesCount[courseCode]['B'] = (gradesCount[courseCode]['B'] || 0) + 1;
                        break;
                    case 'C+':
                        gradesCount[courseCode]['C+'] = (gradesCount[courseCode]['C+'] || 0) + 1;
                        break;
                    case 'C':
                        gradesCount[courseCode]['C'] = (gradesCount[courseCode]['C'] || 0) + 1;
                        break;
                    case 'D':
                        gradesCount[courseCode]['D'] = (gradesCount[courseCode]['D'] || 0) + 1;
                        break;
                    case 'P':
                        gradesCount[courseCode]['P'] = (gradesCount[courseCode]['P'] || 0) + 1;
                        break;
                    case 'F':
                        gradesCount[courseCode]['F'] = (gradesCount[courseCode]['F'] || 0) + 1;
                        break;
                    case 'FE':
                        gradesCount[courseCode]['FE'] = (gradesCount[courseCode]['FE'] || 0) + 1;
                        break;
                    case 'Absent':
                        gradesCount[courseCode]['Absent'] = (gradesCount[courseCode]['Absent'] || 0) + 1;
                        break;
                }
            }
        })
    })

    return gradesCount; //{CST101:{'S':1,'A+':5, ....},...};
}


function calculateGradeCount(subjectGrades){
    let gradeCounts = {} //= {'S':5,'A+':10,....};
    
    GRADES.forEach((grade)=>{
        gradeCounts[grade] = 0; //{'S':0,'A+':0,'A':0, ....};
    })

    for(let subject in subjectGrades){
        let grades = subjectGrades[subject]; //{'S':1,'A+':5, ....}
        for(let grade in grades)
        {
            gradeCounts[grade] += grades[grade];
        }
    }
    return gradeCounts;
}

function sortSubjectsByPassPercentage(subjects, resultAnalysis) {
  if (!Array.isArray(subjects) || !Array.isArray(resultAnalysis)) {
    return [];
  }

  const resultMap = new Map(
    resultAnalysis
      .filter(item => item && item.subjectwithCode_str)
      .map(item => [item.subjectwithCode_str.split(' ')[0], item])
  );

  return subjects
    .map((subject) => {
      const analysis = resultMap.get(subject.courseCode);
      const passPercentage = analysis ? Number(analysis.pass_percentage_including_FE_withheld_and_Absent) : 0;
      const passCounts = analysis ? Number(analysis.pass_Count_including_FE_withheld_and_Absent) : 0;
      const registered = analysis ? Number(analysis.registered_students) : 0;

      return {
        code: subject.courseCode,
        name: subject.courseName,
        passPercentage: Number.isFinite(passPercentage) ? passPercentage : 0,
        passCounts: Number.isFinite(passCounts) ? passCounts : 0,
        failCounts: registered > 0 ? registered - passCounts : 0
      };
    })
    .sort((a, b) => b.passPercentage - a.passPercentage); // best → worst
}

const loginBtn = document.getElementById("loginBtn")
if(loginBtn){
    loginBtn.addEventListener('click',()=>{
        const departmentSelector = document.getElementById('departmentSelector');
        const value = departmentSelector.value;
        
    })
}