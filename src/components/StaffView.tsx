import React, { useMemo, useState } from 'react';
import { Calendar, Clock, UserCheck, UserPlus, UserX, Wallet } from 'lucide-react';
import { AppData, Employee, Role } from '../types';
import {
  computePayroll,
  ds,
  formatINR,
  getTodayNoon,
  isEmpActive,
} from '../lib/store';
import { DataTable, DataTableColumn } from './DataTable';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionHeading,
  StatCard,
  StatusLabel,
  inputClassName,
  labelClassName,
} from './ui';

interface StaffViewProps {
  data: AppData;
  role: Role;
  attendanceDate: string;
  onDateChange: (d: string) => void;
  onSetAttendance: (date: string, empId: string, factor: number) => void;
  onAddEmployee: (name: string, job: string, monthlySalary: number) => void;
  onToast: (msg: string) => void;
}

export const StaffView: React.FC<StaffViewProps> = ({
  data,
  role,
  attendanceDate,
  onDateChange,
  onSetAttendance,
  onAddEmployee,
  onToast,
}) => {
  const T = getTodayNoon();
  const activeDate = attendanceDate || ds(new Date());
  const attDay = data.att[activeDate] || {};
  const activeList = useMemo(
    () => data.emp.filter((e) => isEmpActive(e, activeDate)),
    [data.emp, activeDate]
  );
  const payroll = useMemo(
    () =>
      computePayroll(
        data,
        ds(new Date(T.getFullYear(), T.getMonth(), 1)),
        ds(T)
      ),
    [data, T]
  );

  const [empName, setEmpName] = useState('');
  const [empJob, setEmpJob] = useState('');
  const [empSalary, setEmpSalary] = useState('');

  const getFactor = (empId: string) => (attDay[empId] == null ? 1 : attDay[empId]);
  const countByFactor = (f: number) => activeList.filter((e) => getFactor(e.id) === f).length;

  const ownerColumns: DataTableColumn<Employee>[] = useMemo(
    () => [
      {
        key: 'n',
        header: 'Employee',
        sortValue: (e) => e.n,
        render: (e) => (
          <div>
            <div className="font-medium text-[var(--text-primary)]">{e.n}</div>
            <div className="text-[11.5px] text-[var(--text-muted)]">{e.r}</div>
          </div>
        ),
      },
      {
        key: 'att',
        header: 'Attendance',
        sortValue: (e) => getFactor(e.id),
        render: (e) => {
          const f = getFactor(e.id);
          return (
            <StatusLabel tone={f === 1 ? 'success' : f === 0 ? 'danger' : 'warning'}>
              {f === 1 ? 'Present' : f === 0 ? 'Absent' : 'Half day'}
            </StatusLabel>
          );
        },
      },
      {
        key: 'sal',
        header: 'Monthly salary',
        align: 'right',
        sortValue: (e) => e.sal,
        render: (e) => (
          <span className="font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
            {formatINR(e.sal)}
          </span>
        ),
      },
      {
        key: 'earned',
        header: 'Earned this month',
        align: 'right',
        sortValue: (e) => payroll.by[e.id] || 0,
        render: (e) => (
          <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
            {formatINR(payroll.by[e.id] || 0)}
          </span>
        ),
      },
    ],
    [attDay, payroll]
  );

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim()) {
      onToast('Enter the employee name');
      return;
    }
    onAddEmployee(empName.trim(), empJob.trim() || 'Staff', Number(empSalary) || 0);
    setEmpName('');
    setEmpJob('');
    setEmpSalary('');
  };

  if (role === 'owner') {
    return (
      <div>
        <PageHeader
          title="Staff and salary"
          subtitle="Daily attendance summary and month-to-date earned salaries"
          actions={
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
              <input
                type="date"
                aria-label="Attendance date"
                value={activeDate}
                onChange={(e) => onDateChange(e.target.value || ds(T))}
                className={`${inputClassName} pl-8 w-auto font-mono text-[12.5px]`}
              />
            </div>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label="Present"
            value={String(countByFactor(1))}
            numericValue={countByFactor(1)}
            formatter={(v) => String(Math.round(v))}
            tone="positive"
            icon={UserCheck}
          />
          <StatCard
            label="Half day"
            value={String(countByFactor(0.5))}
            numericValue={countByFactor(0.5)}
            formatter={(v) => String(Math.round(v))}
            tone="warning"
            icon={Clock}
          />
          <StatCard
            label="Absent"
            value={String(countByFactor(0))}
            numericValue={countByFactor(0)}
            formatter={(v) => String(Math.round(v))}
            tone={countByFactor(0) > 0 ? 'negative' : 'default'}
            icon={UserX}
          />
          <StatCard
            label="Salary this month"
            value={formatINR(payroll.sal)}
            numericValue={payroll.sal}
            formatter={formatINR}
            subtext="Pro-rated month-to-date"
            icon={Wallet}
          />
        </div>

        <SectionHeading title="Employee report" meta={`${activeList.length} active employees`} />
        <DataTable
          rows={activeList}
          rowKey={(e) => e.id}
          columns={ownerColumns}
          pageSize={10}
          searchable
          searchPlaceholder="Search employee name or role..."
          searchFilter={(e, q) => `${e.n} ${e.r}`.toLowerCase().includes(q)}
          emptyTitle="No employees yet"
        />
      </div>
    );
  }

  // Staff Entry View
  return (
    <div>
      <PageHeader
        title="Staff entry"
        subtitle="Everyone counts as present unless you mark half day or absent"
        actions={
          <div className="relative flex items-center">
            <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
            <input
              type="date"
              aria-label="Attendance date"
              value={activeDate}
              onChange={(e) => onDateChange(e.target.value || ds(T))}
              className={`${inputClassName} pl-8 w-auto font-mono text-[12.5px]`}
            />
          </div>
        }
      />

      <Card padding="none" className="overflow-hidden">
        {activeList.length === 0 ? (
          <EmptyState
            title="No employees yet"
            description="Add your team members below to start tracking daily attendance."
          />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {activeList.map((e) => {
              const f = getFactor(e.id);
              return (
                <div
                  key={e.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                >
                  <div>
                    <div className="font-medium text-[13.5px] text-[var(--text-primary)]">
                      {e.n}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)]">{e.r}</div>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    {(
                      [
                        [1, 'Present'],
                        [0.5, 'Half day'],
                        [0, 'Absent'],
                      ] as const
                    ).map(([factor, label]) => {
                      const active = f === factor;
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSetAttendance(activeDate, e.id, factor)}
                          className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? factor === 1
                                ? 'bg-[var(--success)] border-[var(--success)] text-slate-950'
                                : factor === 0.5
                                  ? 'bg-[var(--warning)] border-[var(--warning)] text-slate-950'
                                  : 'bg-[var(--danger)] border-[var(--danger)] text-white'
                              : 'bg-[var(--bg-secondary)]/60 border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <SectionHeading title="Add employee" />
      <Card>
        <form onSubmit={handleAddEmployee} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="emp-name" className={labelClassName}>
                Name
              </label>
              <input
                id="emp-name"
                type="text"
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="Employee name"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="emp-job" className={labelClassName}>
                Job
              </label>
              <input
                id="emp-job"
                type="text"
                value={empJob}
                onChange={(e) => setEmpJob(e.target.value)}
                placeholder="Chef, waiter, cashier"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="emp-sal" className={labelClassName}>
                Monthly salary (₹)
              </label>
              <input
                id="emp-sal"
                type="number"
                min={0}
                value={empSalary}
                onChange={(e) => setEmpSalary(e.target.value)}
                placeholder="e.g. 18000"
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>
          </div>
          <Button type="submit" variant="primary">
            <UserPlus className="w-4 h-4" />
            Add employee
          </Button>
        </form>
      </Card>
    </div>
  );
};
