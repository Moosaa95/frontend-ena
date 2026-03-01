import { useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import type { DayLog } from '../api/tripApi';

interface DailyLogSheetProps {
    log: DayLog;
    driverName?: string;
    carrierName?: string;
    truckNumber?: string;
    startDate?: string;
}

// Constants for the grid layout
const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 420;
const GRID_LEFT = 120;
const GRID_TOP = 60;
const GRID_RIGHT = CANVAS_WIDTH - 30;
const GRID_WIDTH = GRID_RIGHT - GRID_LEFT;
const ROW_HEIGHT = 40;
const HOUR_WIDTH = GRID_WIDTH / 24;
const STATUS_ROWS = ['Off Duty', 'Sleeper Berth', 'Driving', 'On Duty\n(Not Driving)'];
const STATUS_KEYS = ['off_duty', 'sleeper', 'driving', 'on_duty'];

const STATUS_COLORS: Record<string, string> = {
    off_duty: '#6366f1',
    sleeper: '#8b5cf6',
    driving: '#22c55e',
    on_duty: '#f59e0b',
};

function drawLogGrid(
    ctx: CanvasRenderingContext2D,
    log: DayLog,
    driverName: string,
    carrierName: string,
    truckNumber: string,
    dateStr: string
) {
    const dpr = window.devicePixelRatio || 1;

    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH * dpr, CANVAS_HEIGHT * dpr);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // ===== Title Bar =====
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Driver's Daily Log — Day ${log.day}`, 12, 21);
    ctx.font = '11px "Inter", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Date: ${dateStr}  |  Driver: ${driverName}  |  Carrier: ${carrierName}  |  Truck: ${truckNumber}`, CANVAS_WIDTH - 12, 21);

    // ===== Header info row =====
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 32, CANVAS_WIDTH, 24);
    ctx.fillStyle = '#475569';
    ctx.font = '10px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
        `Total Miles: ${log.total_miles}  |  Off Duty: ${log.totals.off_duty}h  |  Sleeper: ${log.totals.sleeper}h  |  Driving: ${log.totals.driving}h  |  On Duty: ${log.totals.on_duty}h  |  Total: 24h`,
        12, 48
    );

    // ===== Hour labels across top =====
    ctx.fillStyle = '#334155';
    ctx.font = '9px "Inter", monospace';
    ctx.textAlign = 'center';

    for (let h = 0; h <= 24; h++) {
        const x = GRID_LEFT + h * HOUR_WIDTH;

        if (h < 24) {
            // Hour number
            const label = h === 0 ? 'Mid\nnight' : h === 12 ? 'Noon' : h > 12 ? `${h - 12}` : `${h}`;
            ctx.fillText(label, x + HOUR_WIDTH / 2, GRID_TOP - 6);
        }
    }

    // AM/PM labels
    ctx.font = 'bold 9px "Inter", sans-serif';
    ctx.fillStyle = '#64748b';
    const amCenter = GRID_LEFT + 6 * HOUR_WIDTH;
    const pmCenter = GRID_LEFT + 18 * HOUR_WIDTH;
    ctx.fillText('A.M.', amCenter, GRID_TOP - 18);
    ctx.fillText('P.M.', pmCenter, GRID_TOP - 18);

    // ===== Grid lines & row labels =====
    const gridBottom = GRID_TOP + STATUS_ROWS.length * ROW_HEIGHT;

    for (let row = 0; row <= STATUS_ROWS.length; row++) {
        const y = GRID_TOP + row * ROW_HEIGHT;

        // Horizontal grid line
        ctx.strokeStyle = row === 0 || row === STATUS_ROWS.length ? '#1e293b' : '#cbd5e1';
        ctx.lineWidth = row === 0 || row === STATUS_ROWS.length ? 1.5 : 0.5;
        ctx.beginPath();
        ctx.moveTo(GRID_LEFT, y);
        ctx.lineTo(GRID_RIGHT, y);
        ctx.stroke();

        // Row labels
        if (row < STATUS_ROWS.length) {
            ctx.fillStyle = '#334155';
            ctx.font = 'bold 10px "Inter", sans-serif';
            ctx.textAlign = 'right';
            const labelLines = STATUS_ROWS[row].split('\n');
            if (labelLines.length === 1) {
                ctx.fillText(labelLines[0], GRID_LEFT - 8, y + ROW_HEIGHT / 2 + 4);
            } else {
                ctx.fillText(labelLines[0], GRID_LEFT - 8, y + ROW_HEIGHT / 2 - 2);
                ctx.font = '9px "Inter", sans-serif';
                ctx.fillText(labelLines[1], GRID_LEFT - 8, y + ROW_HEIGHT / 2 + 10);
            }

            // Row number
            ctx.fillStyle = '#94a3b8';
            ctx.font = '9px "Inter", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${row + 1}.`, 4, y + ROW_HEIGHT / 2 + 4);
        }
    }

    // Vertical hour lines
    for (let h = 0; h <= 24; h++) {
        const x = GRID_LEFT + h * HOUR_WIDTH;
        ctx.strokeStyle = h === 0 || h === 12 || h === 24 ? '#1e293b' : '#e2e8f0';
        ctx.lineWidth = h === 0 || h === 12 || h === 24 ? 1.5 : 0.5;
        ctx.beginPath();
        ctx.moveTo(x, GRID_TOP);
        ctx.lineTo(x, gridBottom);
        ctx.stroke();

        // 15-min tick marks
        if (h < 24) {
            for (let q = 1; q <= 3; q++) {
                const qx = x + q * (HOUR_WIDTH / 4);
                ctx.strokeStyle = '#f1f5f9';
                ctx.lineWidth = 0.3;
                ctx.beginPath();
                ctx.moveTo(qx, GRID_TOP);
                ctx.lineTo(qx, gridBottom);
                ctx.stroke();
            }
        }
    }

    // Totals column
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(GRID_RIGHT, GRID_TOP, 30, STATUS_ROWS.length * ROW_HEIGHT);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GRID_RIGHT, GRID_TOP, 30, STATUS_ROWS.length * ROW_HEIGHT);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 8px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Total', GRID_RIGHT + 15, GRID_TOP - 6);
    ctx.fillText('Hours', GRID_RIGHT + 15, GRID_TOP - 0);

    for (let row = 0; row < STATUS_ROWS.length; row++) {
        const y = GRID_TOP + row * ROW_HEIGHT;
        const key = STATUS_KEYS[row];
        const hours = log.totals[key as keyof typeof log.totals] || 0;
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 11px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hours.toFixed(1), GRID_RIGHT + 15, y + ROW_HEIGHT / 2 + 4);

        // Horizontal line in totals column
        if (row > 0) {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(GRID_RIGHT, y);
            ctx.lineTo(GRID_RIGHT + 30, y);
            ctx.stroke();
        }
    }

    // ===== Draw duty status lines =====
    if (log.segments.length > 0) {
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        // First, if first segment doesn't start at 0, draw off-duty from 0
        const firstSeg = log.segments[0];
        if (firstSeg.start_hour > 0) {
            drawStatusLine(ctx, 'off_duty', 0, firstSeg.start_hour);
        }

        for (let i = 0; i < log.segments.length; i++) {
            const seg = log.segments[i];
            const statusKey = normalizeStatus(seg.status);

            // Draw horizontal line for this segment's duration
            drawStatusLine(ctx, statusKey, seg.start_hour, seg.end_hour);

            // Draw vertical transition line to next segment
            if (i < log.segments.length - 1) {
                const nextSeg = log.segments[i + 1];
                const nextStatusKey = normalizeStatus(nextSeg.status);
                drawTransitionLine(ctx, statusKey, nextStatusKey, seg.end_hour);
            }
        }

        // Fill remaining time as off-duty to end of day
        const lastSeg = log.segments[log.segments.length - 1];
        if (lastSeg.end_hour < 24) {
            const lastStatusKey = normalizeStatus(lastSeg.status);
            drawTransitionLine(ctx, lastStatusKey, 'off_duty', lastSeg.end_hour);
            drawStatusLine(ctx, 'off_duty', lastSeg.end_hour, 24);
        }
    } else {
        // No segments — entire day is off-duty
        drawStatusLine(ctx, 'off_duty', 0, 24);
    }

    // ===== Remarks section =====
    const remarksY = gridBottom + 16;
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 10px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Remarks:', 12, remarksY);

    ctx.fillStyle = '#475569';
    ctx.font = '9px "Inter", sans-serif';
    const maxRemarks = Math.min(log.remarks.length, 6);
    for (let i = 0; i < maxRemarks; i++) {
        const col = i < 3 ? 0 : 1;
        const row = i % 3;
        const x = 12 + col * (CANVAS_WIDTH / 2);
        const y = remarksY + 14 + row * 13;
        const text = log.remarks[i].length > 70 ? log.remarks[i].substring(0, 67) + '...' : log.remarks[i];
        ctx.fillText(text, x, y);
    }
    if (log.remarks.length > 6) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`... and ${log.remarks.length - 6} more entries`, 12, remarksY + 14 + 3 * 13);
    }
}

function normalizeStatus(status: string): string {
    if (status === 'on_duty_not_driving' || status === 'on_duty') return 'on_duty';
    if (status === 'sleeper_berth' || status === 'sleeper') return 'sleeper';
    if (status === 'off_duty') return 'off_duty';
    if (status === 'driving') return 'driving';
    return 'on_duty';
}

function getRowIndex(statusKey: string): number {
    return STATUS_KEYS.indexOf(statusKey);
}

function drawStatusLine(ctx: CanvasRenderingContext2D, statusKey: string, startHour: number, endHour: number) {
    const rowIdx = getRowIndex(statusKey);
    if (rowIdx < 0) return;

    const y = GRID_TOP + rowIdx * ROW_HEIGHT + ROW_HEIGHT / 2;
    const x1 = GRID_LEFT + startHour * HOUR_WIDTH;
    const x2 = GRID_LEFT + endHour * HOUR_WIDTH;

    ctx.strokeStyle = STATUS_COLORS[statusKey] || '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
}

function drawTransitionLine(ctx: CanvasRenderingContext2D, fromStatus: string, toStatus: string, hour: number) {
    const fromRow = getRowIndex(fromStatus);
    const toRow = getRowIndex(toStatus);
    if (fromRow < 0 || toRow < 0 || fromRow === toRow) return;

    const x = GRID_LEFT + hour * HOUR_WIDTH;
    const y1 = GRID_TOP + fromRow * ROW_HEIGHT + ROW_HEIGHT / 2;
    const y2 = GRID_TOP + toRow * ROW_HEIGHT + ROW_HEIGHT / 2;

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.stroke();
}

export default function DailyLogSheet({
    log,
    driverName = 'Driver',
    carrierName = 'Carrier',
    truckNumber = 'T-001',
    startDate,
}: DailyLogSheetProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Calculate date string
    let dateStr = startDate || new Date().toLocaleDateString();
    if (log.day > 1 && startDate) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + log.day - 1);
        dateStr = d.toLocaleDateString();
    }

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = CANVAS_WIDTH * dpr;
        canvas.height = CANVAS_HEIGHT * dpr;
        canvas.style.width = `${CANVAS_WIDTH}px`;
        canvas.style.height = `${CANVAS_HEIGHT}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.scale(dpr, dpr);

        drawLogGrid(ctx, log, driverName, carrierName, truckNumber, dateStr);
    }, [log, driverName, carrierName, truckNumber, dateStr]);

    const handleExportPDF = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'px',
            format: [CANVAS_WIDTH, CANVAS_HEIGHT]
        });

        const imgData = canvas.toDataURL('image/png', 1.0);
        pdf.addImage(imgData, 'PNG', 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        const safeDate = dateStr.replace(/\//g, '-');
        pdf.save(`ENA-Log_Day_${log.day}_${safeDate}.pdf`);
    };

    return (
        <div className="log-sheet-wrapper">
            <div className="log-sheet-actions" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                <button className="export-pdf-btn" onClick={handleExportPDF} title="Download as PDF">
                    <span style={{ marginRight: '6px' }}>📥</span> Download PDF
                </button>
            </div>
            <div className="log-sheet">
                <canvas
                    ref={canvasRef}
                    className="log-canvas"
                />
            </div>
        </div>
    );
}
