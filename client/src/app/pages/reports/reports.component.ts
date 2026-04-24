import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TaskService } from '../../core/services';
import { ToastrService } from 'ngx-toastr';
import { Subject, takeUntil, Observable } from 'rxjs';
import { Store, Select } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';

import { Chart, ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import {
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  TimeScale,
  Title,
  Tooltip,
  Legend,
  TimeSeriesScale,
} from 'chart.js';
import 'chart.js/auto';
import 'chartjs-adapter-date-fns';

// PDF export imports
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { PrimaryButtonComponent } from '../../shared/components/buttons/primary-button/primary-button.component';

// Register the required Chart.js components
Chart.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  TimeScale,
  TimeSeriesScale,
  Title,
  Tooltip,
  Legend,
);

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    BaseChartDirective,
    PrimaryButtonComponent,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit, OnDestroy {
  @Select(AuthState.user) user$!: Observable<any>;
  @Select(AuthState.role) userRole$!: Observable<string>;

  @ViewChild(BaseChartDirective) chart: BaseChartDirective | undefined;
  @ViewChild('reportContent') reportContent: ElementRef | undefined;

  private destroy$ = new Subject<void>();

  // Make Math available in template
  Math = Math;

  // User role management
  userRole: 'HR_HEAD' | 'HR_MANAGER' | null = null;

  // Date range filters
  timeRange: 'monthly' | 'quarterly' | 'yearly' = 'monthly';
  timeRanges = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' },
  ];
  startDate: Date = new Date();
  endDate: Date = new Date();

  // API Response data
  reportsData: any = null;

  // Task analytics data
  tasksByPriority: { name: string; count: number; color: string }[] = [];
  tasksByDepartment: { name: string; count: number; color: string }[] = [];
  taskTrends: { date: Date; created: number; completed: number }[] = [];
  taskStatusDistribution: { status: string; count: number; color: string }[] =
    [];
  selectedDepartment: string = 'all';

  isExporting: boolean = false;

  // Chart configurations
  public priorityChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        titleFont: {
          size: 14,
        },
        bodyFont: {
          size: 13,
        },
        callbacks: {
          label: function (context: any) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const dataset = context.dataset;
            // Use type-safe reduction with number assertions
            const total = dataset.data.reduce(
              (acc: number, data: number) => acc + (data || 0),
              0,
            );
            const percentage = Math.round(((value || 0) / total) * 100);
            return `${label}: ${value} (${percentage}%)`;
          },
        },
      },
    },
    layout: {
      padding: 15,
    },
  };

  public departmentChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        callbacks: {
          label: function (context: any) {
            return `Tasks: ${context.parsed.x}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: true,
          color: 'rgba(226, 232, 240, 0.7)',
        },
        ticks: {
          precision: 0,
        },
      },
      y: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            size: 11,
          },
          padding: 10,
        },
      },
    },
    layout: {
      padding: {
        top: 5,
        bottom: 5,
      },
    },
  };

  public trendsChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        type: 'time',
        time: {
          unit: 'day',
          tooltipFormat: 'MMM d, yyyy',
          displayFormats: {
            day: 'MMM d',
          },
        },
        grid: {
          display: true,
          color: 'rgba(226, 232, 240, 0.5)',
        },
        title: {
          display: true,
          text: 'Date',
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(226, 232, 240, 0.5)',
        },
        title: {
          display: true,
          text: 'Number of Tasks',
        },
      },
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 15,
          boxWidth: 8,
        },
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        mode: 'index',
        intersect: false,
      },
    },
    elements: {
      line: {
        tension: 1, // Smoother curve
      },
      point: {
        radius: 3,
        hoverRadius: 5,
      },
    },
    interaction: {
      mode: 'index',
      intersect: false,
    },
  };

  public statusChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        callbacks: {
          label: function (context: any) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const dataset = context.dataset;
            // Use type-safe reduction with number assertions
            const total = dataset.data.reduce(
              (acc: number, data: number) => acc + (data || 0),
              0,
            );
            const percentage = Math.round(((value || 0) / total) * 100);
            return `${label}: ${value} (${percentage}%)`;
          },
        },
      },
    },
    // Define cutout correctly for Chart.js v3+
    elements: {
      arc: {
        borderWidth: 0,
      },
    },
  };

  // Chart data
  public priorityChartData: ChartData<'pie'> = {
    labels: [],
    datasets: [{ data: [], backgroundColor: [] }],
  };

  public departmentChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [{ data: [], backgroundColor: [], label: 'Tasks' }],
  };

  public trendsChartData: ChartData<'line'> = {
    labels: [],
    datasets: [
      { data: [], label: 'Created Tasks', borderColor: '#3e95cd', fill: false },
      {
        data: [],
        label: 'Completed Tasks',
        borderColor: '#42b883',
        fill: false,
      },
    ],
  };

  public statusChartData: ChartData<'doughnut'> = {
    labels: [],
    datasets: [
      {
        data: [],
        backgroundColor: [],
        hoverOffset: 4,
      },
    ],
  };

  // Chart types
  public priorityChartType: ChartType = 'pie';
  public departmentChartType: ChartType = 'bar';
  public trendsChartType: ChartType = 'line';
  public statusChartType: ChartType = 'doughnut';

  // KPI metrics
  totalTasks: number = 0;
  completedTasks: number = 0;
  criticalTasks: number = 0;
  avgCompletionTime: number = 0;

  // Departments for filtering
  departments: { id: string; name: string }[] = [
    { id: 'all', name: 'All Departments' },
    { id: 'hr', name: 'Human Resources' },
    { id: 'it', name: 'Information Technology' },
    { id: 'finance', name: 'Finance' },
    { id: 'marketing', name: 'Marketing' },
    { id: 'operations', name: 'Operations' },
  ];

  constructor(
    private taskService: TaskService,
    private toastr: ToastrService,
    private store: Store,
  ) {}

  ngOnInit(): void {
    this.getUserRole();
    this.initDateRange();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private getUserRole(): void {
    // Use store.select instead of @Select decorator for more reliable access
    this.store
      .select(AuthState.user)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.userRole = user?.role as 'HR_HEAD' | 'HR_MANAGER';
          if (this.userRole === 'HR_HEAD') {
            this.fetchReportsData();
          } else {
            this.toastr.warning('Reports are only available for HR Head users');

            this.updateCharts();
          }
        },
        error: (error) => {
          console.error('Error getting user from store:', error);
          this.toastr.error('Error getting user role');
          this.updateCharts();
        },
      });
  }

  initDateRange(): void {
    const today = new Date();
    this.endDate = new Date(today);

    switch (this.timeRange) {
      case 'monthly':
        this.startDate = new Date(
          today.getFullYear(),
          today.getMonth() - 1,
          today.getDate(),
        );
        break;
      case 'quarterly':
        this.startDate = new Date(
          today.getFullYear(),
          today.getMonth() - 3,
          today.getDate(),
        );
        break;
      case 'yearly':
        this.startDate = new Date(
          today.getFullYear() - 1,
          today.getMonth(),
          today.getDate(),
        );
        break;
      default:
        this.startDate = new Date(
          today.getFullYear(),
          today.getMonth() - 1,
          today.getDate(),
        );
    }
  }

  fetchReportsData(): void {
    this.taskService
      .getReportsData(this.timeRange)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.reportsData = response;
          this.processApiResponse();
          this.updateCharts();
        },
        error: (err) => {
          console.error('Error fetching reports data:', err);
          this.toastr.error('Failed to load reports data');
          this.updateCharts();
        },
      });
  }

  processApiResponse(): void {
    if (!this.reportsData) return;

    // Process overall metrics
    const metrics = this.reportsData.overallMetrics;
    this.totalTasks = metrics.totalTasks || 0;
    this.completedTasks = metrics.completedTasks || 0;
    this.criticalTasks = metrics.criticalTasks || 0;
    this.avgCompletionTime = metrics.avgDaysToComplete || 0;

    // Process priority distribution
    this.processPriorityData();

    // Process department distribution
    this.processDepartmentData();

    // Process status distribution
    this.processStatusData();

    // Process weekly trends
    this.processTrendData();
  }

  processPriorityData(): void {
    const priorityColors = {
      critical: '#dc2626',
      high: '#ea580c',
      medium: '#ca8a04',
      low: '#16a34a',
    };

    const priorityData = this.reportsData.priorityDistribution || {};
    this.tasksByPriority = Object.entries(priorityData).map(
      ([priority, count]) => ({
        name: priority.charAt(0).toUpperCase() + priority.slice(1),
        count: count as number,
        color:
          priorityColors[
            priority.toLowerCase() as keyof typeof priorityColors
          ] || '#64748b',
      }),
    );
  }

  processDepartmentData(): void {
    const deptColors = [
      '#3e95cd',
      '#8e5ea2',
      '#3cba9f',
      '#e8c3b9',
      '#c45850',
      '#ff8c00',
      '#42a5f5',
      '#ab47bc',
    ];

    const departmentData = this.reportsData.departmentDistribution || {};
    this.tasksByDepartment = Object.entries(departmentData).map(
      ([dept, count], index) => ({
        name: dept,
        count: count as number,
        color: deptColors[index % deptColors.length],
      }),
    );
  }

  processStatusData(): void {
    const statusColors = {
      new: '#9ca3af',
      'to-do': '#3b82f6',
      'in-progress': '#f59e0b',
      completed: '#10b981',
      archived: '#6366f1',
    };

    const statusData = this.reportsData.statusDistribution || {};
    this.taskStatusDistribution = Object.entries(statusData).map(
      ([status, count]) => ({
        status:
          status === 'In-Progress'
            ? 'In-Progress'
            : status === 'To-Do'
              ? 'To-Do'
              : status.charAt(0).toUpperCase() + status.slice(1).toLowerCase(),
        count: count as number,
        color:
          statusColors[
            status.toLowerCase().replace('-', '-') as keyof typeof statusColors
          ] || '#64748b',
      }),
    );
  }

  processTrendData(): void {
    const weeklyTrends = this.reportsData.weeklyTrends || [];

    this.taskTrends = weeklyTrends.map((week: any) => {
      // Parse the week start date
      const startDate = new Date(week.dateRange.start);
      return {
        date: startDate,
        created: week.created || 0,
        completed: week.completed || 0,
      };
    });

    // Sort by date to ensure proper order
    this.taskTrends.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  updateCharts(): void {
    this.updatePriorityChart();
    this.updateDepartmentChart();
    this.updateTrendsChart();
    this.updateStatusChart();

    if (this.chart?.chart) {
      this.chart.chart.update();
    }
  }

  updatePriorityChart(): void {
    this.priorityChartData = {
      labels: this.tasksByPriority.map((item) => item.name),
      datasets: [
        {
          data: this.tasksByPriority.map((item) => item.count),
          backgroundColor: this.tasksByPriority.map((item) => item.color),
        },
      ],
    };
  }

  updateDepartmentChart(): void {
    this.departmentChartData = {
      labels: this.tasksByDepartment.map((item) => item.name),
      datasets: [
        {
          data: this.tasksByDepartment.map((item) => item.count),
          backgroundColor: this.tasksByDepartment.map((item) => item.color),
          label: 'Tasks',
        },
      ],
    };
  }

  updateTrendsChart(): void {
    const dates = this.taskTrends.map((item) => item.date);
    const created = this.taskTrends.map((item) => item.created);
    const completed = this.taskTrends.map((item) => item.completed);

    this.trendsChartData = {
      labels: dates,
      datasets: [
        {
          data: created,
          label: 'Created Tasks',
          borderColor: '#3e95cd',
          backgroundColor: 'rgba(62, 149, 205, 0.1)',
          tension: 0.4,
          fill: true,
        },
        {
          data: completed,
          label: 'Completed Tasks',
          borderColor: '#42b883',
          backgroundColor: 'rgba(66, 184, 131, 0.1)',
          tension: 0.4,
          fill: true,
        },
      ],
    };
  }

  updateStatusChart(): void {
    this.statusChartData = {
      labels: this.taskStatusDistribution.map((item) => item.status),
      datasets: [
        {
          data: this.taskStatusDistribution.map((item) => item.count),
          backgroundColor: this.taskStatusDistribution.map(
            (item) => item.color,
          ),
          hoverOffset: 4,
        },
      ],
    };
  }

  onTimeRangeChange(): void {
    this.initDateRange();
    if (this.userRole === 'HR_HEAD') {
      this.fetchReportsData();
    } else {
      this.updateCharts();
    }
  }

  formatDate(date: Date | null): string {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  exportAsPDF(): void {
    if (!this.reportContent) return;

    this.isExporting = true;

    const element = this.reportContent.nativeElement;
    const fileName = `Analytics_Report_${this.formatDateForFileName(new Date())}.pdf`;

    const options = {
      scale: 1.5,
      useCORS: true,
      scrollX: 0,
      scrollY: 0,
    };

    html2canvas(element, options).then((canvas) => {
      const imgWidth = 595.28;
      const pageHeight = 841.89;

      const contentWidth = canvas.width;
      const contentHeight = canvas.height;
      const ratio = contentWidth / contentHeight;

      const imgHeight = imgWidth / ratio;
      const heightLeft = contentHeight;

      const pdf = new jsPDF('p', 'pt', 'a4');

      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Analytics Report', 40, 40);

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      const dateRange = `${this.formatDate(this.startDate)} - ${this.formatDate(this.endDate)}`;
      pdf.text(`Date Range: ${dateRange}`, 40, 70);
      pdf.text(`Generated on: ${this.formatDate(new Date())}`, 40, 90);

      if (this.selectedDepartment !== 'all') {
        const deptName =
          this.departments.find((d) => d.id === this.selectedDepartment)
            ?.name || '';
        pdf.text(`Department: ${deptName}`, 40, 110);
      }

      pdf.setLineWidth(0.5);
      pdf.line(40, 125, 555, 125);

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 20, 140, imgWidth - 40, imgHeight);

      let position = 140 + imgHeight;

      while (position < heightLeft) {
        pdf.addImage(
          imgData,
          'PNG',
          20,
          -(position - 140),
          imgWidth - 40,
          imgHeight,
        );
        position += pageHeight - 140;
      }

      const pageCount = pdf.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(10);
        pdf.setTextColor(150);
        pdf.text(`Page ${i} of ${pageCount}`, 40, pageHeight - 30);
        pdf.text(
          `Alert Center Analytics`,
          pdf.internal.pageSize.getWidth() - 150,
          pageHeight - 30,
        );
      }

      pdf.save(fileName);
      this.isExporting = false;
    });
  }

  formatDateForFileName(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
