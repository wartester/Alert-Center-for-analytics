import connect from "../database/connection.js";
import { hashPassword } from "../modules/auth/auth.util.js";
import dotenv from "dotenv";
import path from "path";
import { __dirname } from "./path.util.js";

dotenv.config({ path: path.resolve(__dirname, ".env") });
import userService from "../modules/users/user.service.js";
import departmentService from "../modules/departments/department.service.js";
import taskService from "../modules/tasks/task.service.js";

const departmentsData = [
    { name: 'Engineering', location: 'Building A' },
    { name: 'Human Resources', location: 'Building B' },
    { name: 'Finance', location: 'Building C' },
    { name: 'Marketing', location: 'Building D' },
    { name: 'Sales', location: 'Building E' },
    { name: 'Legal', location: 'Building F' },
    { name: 'Customer Support', location: 'Building G' },
    { name: 'IT Department', location: 'Building H' },
    { name: 'Product Development', location: 'Building I' },
    { name: 'Operations', location: 'Building J' }
];

const seedUsers = [
    // HR_HEAD
    {
        firstName: 'Laura',
        lastName: 'Williams',
        email: 'laura.williams@company.com',
        gender: 'female',
        role: 'HR_HEAD',
        EID: 'EID001',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Laura@1234',
        createdAt: new Date('2023-01-15T10:30:00Z')
    },
    {
        firstName: 'David',
        lastName: 'Anderson',
        email: 'david.anderson@company.com',
        gender: 'male',
        role: 'HR_HEAD',
        EID: 'EID002',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'David!5678',
        createdAt: new Date('2023-02-18T14:45:00Z')
    },

    // HR_MANAGER (20 users)
    {
        firstName: 'Emily',
        lastName: 'Clark',
        email: 'emily.clark@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID003',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Emily#7890',
        createdAt: new Date('2023-03-10T09:20:00Z')
    },
    {
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'michael.brown@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID004',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Mike@4321',
        createdAt: new Date('2023-04-05T11:30:00Z')
    },
    {
        firstName: 'Sophia',
        lastName: 'Martinez',
        email: 'sophia.martinez@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID005',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Sophie2024!',
        createdAt: new Date('2023-05-12T08:00:00Z')
    },
    {
        firstName: 'James',
        lastName: 'Lee',
        email: 'james.lee@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID006',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'James$pass1',
        createdAt: new Date('2023-06-18T15:45:00Z')
    },
    {
        firstName: 'Olivia',
        lastName: 'Taylor',
        email: 'olivia.taylor@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID007',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Olivia123!',
        createdAt: new Date('2023-07-22T13:15:00Z')
    },
    {
        firstName: 'Daniel',
        lastName: 'Garcia',
        email: 'daniel.garcia@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID008',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Danny#456',
        createdAt: new Date('2023-08-30T16:40:00Z')
    },
    {
        firstName: 'Ava',
        lastName: 'Rodriguez',
        email: 'ava.rodriguez@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID009',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Ava@3210',
        createdAt: new Date('2023-09-10T12:25:00Z')
    },
    {
        firstName: 'Ethan',
        lastName: 'Hernandez',
        email: 'ethan.hernandez@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID010',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Eth@2025!',
        createdAt: new Date('2023-10-05T17:00:00Z')
    },
    {
        firstName: 'Mia',
        lastName: 'Lopez',
        email: 'mia.lopez@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID011',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'MiaPass@12',
        createdAt: new Date('2023-11-15T09:45:00Z')
    },
    {
        firstName: 'Alexander',
        lastName: 'Gonzalez',
        email: 'alexander.gonzalez@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID012',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Alex@007!',
        createdAt: new Date('2023-12-01T10:15:00Z')
    },
    {
        firstName: 'Isabella',
        lastName: 'Wilson',
        email: 'isabella.wilson@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID013',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'IsaBell#88',
        createdAt: new Date('2024-01-10T14:00:00Z')
    },
    {
        firstName: 'Benjamin',
        lastName: 'Moore',
        email: 'benjamin.moore@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID014',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Ben$pass99',
        createdAt: new Date('2024-02-25T15:30:00Z')
    },
    {
        firstName: 'Charlotte',
        lastName: 'Jackson',
        email: 'charlotte.jackson@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID015',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Char#44$$',
        createdAt: new Date('2024-03-12T08:50:00Z')
    },
    {
        firstName: 'Logan',
        lastName: 'Martin',
        email: 'logan.martin@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID016',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Logan@555',
        createdAt: new Date('2024-04-08T13:35:00Z')
    },
    {
        firstName: 'Amelia',
        lastName: 'Lee',
        email: 'amelia.lee@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID017',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Amelia*21!',
        createdAt: new Date('2024-05-01T11:10:00Z')
    },
    {
        firstName: 'Henry',
        lastName: 'Perez',
        email: 'henry.perez@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID018',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Henry@007!',
        createdAt: new Date('2024-06-18T16:55:00Z')
    },
    {
        firstName: 'Evelyn',
        lastName: 'Hall',
        email: 'evelyn.hall@company.com',
        gender: 'female',
        role: 'HR_MANAGER',
        EID: 'EID019',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Ev@12345',
        createdAt: new Date('2024-07-20T10:30:00Z')
    },
    {
        firstName: 'Sebastian',
        lastName: 'Young',
        email: 'sebastian.young@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID020',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Sebas#678',
        createdAt: new Date('2024-08-05T09:40:00Z')
    },
    {
        firstName: 'Harper',
        lastName: 'Allen',
        email: 'harper.allen@company.com',
        gender: 'other',
        role: 'HR_MANAGER',
        EID: 'EID021',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Harper!88',
        createdAt: new Date('2024-09-13T14:20:00Z')
    },
    {
        firstName: 'Jack',
        lastName: 'Scott',
        email: 'jack.scott@company.com',
        gender: 'male',
        role: 'HR_MANAGER',
        EID: 'EID022',
        departmentId: '682ef671d128a7bdf8fcfc4d',
        password: 'Jack$2025',
        createdAt: new Date('2024-10-28T12:00:00Z')
    }
];



const tasks = [
    {
        title: "Address High Employee Turnover in Sales Department",
        insightSummary: "In the Sales Department, 35% of employees have marked 'bad manager' as the reason for leaving. Investigate and implement solutions to improve management practices.",
        departmentId: "682ef671d128a7bdf8fcfc4c", // Engineering
        createdAt: new Date("2025-05-22T10:03:29.427+00:00"),
        status: "new",
        priority: "critical",
        isArchived: false,
    },
    {
        title: "Address Low Performance in Marketing Team",
        insightSummary: "42% of the marketing team are identified as low performers in their current roles. Develop strategies for performance improvement and targeted training.",
        departmentId: "682ef671d128a7bdf8fcfc4f", // Marketing
        createdAt: new Date("2025-05-22T10:05:29.429+00:00"),
        status: "To-Do",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Improve Employee Retention in Sales",
        insightSummary: "In the Sales department, 35% of employees left due to 'poor managerial support'. Work on leadership training and enhance manager-employee communication.",
        departmentId: "682ef671d128a7bdf8fcfc50", // Sales
        createdAt: new Date("2025-05-22T10:10:29.429+00:00"),
        status: "In-Progress",
        priority: "medium",
        isArchived: false,
    },
    {
        title: "Address Compliance Issues in Legal Department",
        insightSummary: "Review employee compliance issues raised by 15% of the team, focusing on industry-specific regulations affecting staff satisfaction.",
        departmentId: "682ef671d128a7bdf8fcfc51", // Legal
        createdAt: new Date("2025-05-22T10:15:29.429+00:00"),
        status: "new",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Review High Number of Employee Complaints in Customer Support",
        insightSummary: "Customer Support reports a high number of employee dissatisfaction, with 22% of staff citing 'unfair workload distribution' as a key concern.",
        departmentId: "682ef671d128a7bdf8fcfc52", // Customer Support
        createdAt: new Date("2025-05-22T10:20:29.429+00:00"),
        status: "new",
        priority: "medium",
        isArchived: false,
    },
    {
        title: "Increase Employee Satisfaction in IT Department",
        insightSummary: "Recent surveys show 18% of IT staff report feeling underappreciated. Develop a reward and recognition program to boost morale.",
        departmentId: "682ef671d128a7bdf8fcfc53", // IT Department
        createdAt: new Date("2025-05-22T10:25:29.429+00:00"),
        status: "In-Progress",
        priority: "critical",
        isArchived: false,
    },
    {
        title: "Targeted Leadership Training for HR Managers",
        insightSummary: "Data indicates that 28% of HR managers feel unprepared for leadership roles. Launch a leadership training program to address skill gaps.",
        departmentId: "682ef671d128a7bdf8fcfc54", // Product Development
        createdAt: new Date("2025-05-22T10:30:29.429+00:00"),
        status: "To-Do",
        priority: "medium",
        isArchived: false,
    },
    {
        title: "Streamline HR Recruitment Process",
        insightSummary: "Recent analytics suggest that 25% of new hires in HR have cited 'confusing onboarding process' as a barrier to early success. Revise the recruitment and onboarding process.",
        departmentId: "682ef671d128a7bdf8fcfc55", // Operations
        createdAt: new Date("2025-05-22T10:35:29.429+00:00"),
        status: "To-Do",
        priority: "low",
        isArchived: false,
    },
    {
        title: "Post New HR Specialist Role to Address Workload",
        insightSummary: "In response to increasing HR team workload, a review of the department revealed 40% of HR staff report 'overburdened tasks'. Post the HR Specialist job opening.",
        departmentId: "682ef671d128a7bdf8fcfc4d", // Human Resources
        createdAt: new Date("2025-05-22T10:40:29.429+00:00"),
        status: "new",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Complete HR Compliance Audit for Q1",
        insightSummary: "Internal audit reveals that 12% of HR records are incomplete. Ensure all employee documentation is updated and in compliance with company standards.",
        departmentId: "682ef671d128a7bdf8fcfc4e", // Finance
        createdAt: new Date("2025-05-22T10:45:29.429+00:00"),
        status: "In-Progress",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Improve Company Website to Reflect HR Culture",
        insightSummary: "Customer and employee feedback indicate that the company website lacks clear information about the organizational culture and HR initiatives. Revamp website content.",
        departmentId: "682ef671d128a7bdf8fcfc4f", // Marketing
        createdAt: new Date("2025-05-22T10:50:29.429+00:00"),
        status: "To-Do",
        priority: "low",
        isArchived: false,
    },
    {
        title: "Conduct HR Satisfaction Survey for Employees",
        insightSummary: "Analyze the results from the latest employee satisfaction survey where 28% of employees report feeling unsupported by HR. Develop action plans based on the findings.",
        departmentId: "682ef671d128a7bdf8fcfc50", // Sales
        createdAt: new Date("2025-05-22T10:55:29.429+00:00"),
        status: "new",
        priority: "medium",
        isArchived: false,
    },
    {
        title: "Review HR Legal Documentation and Policies",
        insightSummary: "Audit HR-related legal documentation to ensure all contracts, agreements, and policies are aligned with recent labor law updates.",
        departmentId: "682ef671d128a7bdf8fcfc51", // Legal
        createdAt: new Date("2025-05-22T11:00:29.429+00:00"),
        status: "new",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Set Up Employee Feedback System for HR",
        insightSummary: "Create a more effective employee feedback system to capture employee concerns and suggestions related to HR practices and the work environment.",
        departmentId: "682ef671d128a7bdf8fcfc52", // Customer Support
        createdAt: new Date("2025-05-22T11:05:29.429+00:00"),
        status: "To-Do",
        priority: "low",
        isArchived: false,
    },
    {
        title: "Review IT Disaster Recovery Plan for HR Data",
        insightSummary: "Ensure HR-related data is adequately protected in case of a disaster, focusing on compliance and privacy concerns regarding employee information.",
        departmentId: "682ef671d128a7bdf8fcfc53", // IT Department
        createdAt: new Date("2025-05-22T11:10:29.429+00:00"),
        status: "new",
        priority: "high",
        isArchived: false,
    },
    {
        title: "Develop HR Training for Managers on Employee Engagement",
        insightSummary: "Analysis shows that 30% of managers lack skills in effective employee engagement. Create a tailored training program for managers to improve employee relationships.",
        departmentId: "682ef671d128a7bdf8fcfc54", // Product Development
        createdAt: new Date("2025-05-22T11:15:29.429+00:00"),
        status: "In-Progress",
        priority: "medium",
        isArchived: false,
    },
    {
        title: "Optimize HR Office Space for Collaboration",
        insightSummary: "Survey results indicate that 18% of HR employees feel the current office layout hinders team collaboration. Redesign the office space for better interaction.",
        departmentId: "682ef671d128a7bdf8fcfc55", // Operations
        createdAt: new Date("2025-05-22T11:20:29.429+00:00"),
        status: "new",
        priority: "low",
        isArchived: false,
    },
    {
        title: "Coordinate HR Team Training on Employee Benefits",
        insightSummary: "Feedback indicates that 22% of HR staff are not up-to-date with the latest benefits packages. Organize training to keep HR staff informed on current benefits offerings.",
        departmentId: "682ef671d128a7bdf8fcfc4d", // Human Resources
        createdAt: new Date("2025-05-22T11:25:29.429+00:00"),
        status: "To-Do",
        priority: "medium",
        isArchived: false,
    }
];


connect().then(async () => {
    const updatedUsers = await Promise.all(seedUsers.map(async (user) => {
        const password = user.password;
        delete user.password;
        return {
            ...user,
            password_hash: await hashPassword(password)
        }
    }))
    // await userService.createManyUsers(updatedUsers)

    // const departments = await Promise.all(departmentsData.map(async (department) => {
    //     return await departmentService.createDepartment(department)
    // }))

    const Tasks = await Promise.all(tasks.map(async (task) => await taskService.createTask(task)));
    console.log(Tasks);

    // console.log(departments)

    // console.log(await userService.getAllUsers())
    // console.log(await employeeService.getAllEmployees())
    // console.log("Users created successfully");
    process.exit(0);
})


