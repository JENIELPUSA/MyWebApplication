import React, { useState, useRef, useCallback, useEffect, useContext, useMemo } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import bispulogo from "../../assets/bipsulogo.png";
import { DepartmentDisplayContext } from "../../contexts/DepartmentContext/DepartmentContext";
import { LaboratoryContext } from "../../contexts/LaboratoryContext/LaboratoryContext";
import { AddAssignContext } from "../../contexts/AssignContext/AddAssignContext";
import { UserDataContext } from "../../contexts/UserContext/UserContext";

import {
    FileText,
    X,
    Download,
    Loader2,
    Printer,
    ArrowLeft,
    Eye,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";

// ============================================================
//  TOAST COMPONENT (inline, no extra library)
// ============================================================
function Toast({ toast, onClose }) {
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(onClose, 3500);
        return () => clearTimeout(timer);
    }, [toast, onClose]);

    if (!toast) return null;

    const isSuccess = toast.type === "success";
    const Icon = isSuccess ? CheckCircle2 : AlertCircle;

    return (
        <div
            className={`fixed top-4 right-4 z-[10000] flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border
                ${isSuccess
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-red-50 border-red-200 text-red-900"
                } animate-in fade-in slide-in-from-top-2 duration-300`}
            style={{ maxWidth: "380px" }}
        >
            <Icon
                className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isSuccess ? "text-emerald-600" : "text-red-600"}`}
            />
            <div className="flex-1 text-sm">
                {toast.title && (
                    <div className="font-bold mb-0.5">{toast.title}</div>
                )}
                <div className={`${isSuccess ? "text-emerald-700" : "text-red-700"} text-xs whitespace-pre-line`}>
                    {toast.message}
                </div>
            </div>
            <button
                onClick={onClose}
                className={`p-0.5 rounded hover:bg-black/5 ${isSuccess ? "text-emerald-500" : "text-red-500"}`}
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
}

// ============================================================
//  PREPARED BY COMBOBOX (autocomplete from incharges)
// ============================================================
const getFullName = (u) =>
    [u?.FirstName, u?.Middle, u?.LastName]
        .map((s) => (s || "").trim())
        .filter(Boolean)
        .join(" ");

function PreparedByCombobox({ value, onChange, options = [], loading = false }) {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    // Close kapag nag-click sa labas
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filtered = useMemo(() => {
        const q = (value || "").trim().toLowerCase();
        const list = (options || []).map((u) => ({
            id: u._id,
            name: getFullName(u),
            username: u.username,
        }));
        if (!q) return list;
        return list.filter(
            (u) =>
                u.name.toLowerCase().includes(q) ||
                (u.username || "").toLowerCase().includes(q)
        );
    }, [options, value]);

    const handleSelect = (name) => {
        onChange(name);
        setOpen(false);
    };

    return (
        <div ref={wrapperRef} className="relative">
            <input
                type="text"
                value={value}
                onChange={(e) => {
                    onChange(e.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                    if (e.key === "Escape") setOpen(false);
                    if (e.key === "Enter" && open && filtered.length > 0) {
                        e.preventDefault();
                        handleSelect(filtered[0].name);
                    }
                }}
                autoComplete="off"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                    focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Type to search incharge..."
            />

            {open && (
                <div
                    className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200
                        rounded-xl shadow-lg max-h-48 overflow-y-auto"
                >
                    {loading ? (
                        <div className="px-4 py-3 text-xs text-gray-500 flex items-center gap-2">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Loading incharges...
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="px-4 py-3 text-xs text-gray-500">
                            No incharge found. You can keep your typed name.
                        </div>
                    ) : (
                        filtered.map((u) => (
                            <button
                                type="button"
                                key={u.id}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleSelect(u.name)}
                                className="w-full text-left px-4 py-2 hover:bg-blue-50 transition-colors
                                    border-b border-gray-100 last:border-b-0"
                            >
                                <div className="text-sm font-medium text-gray-800">
                                    {u.name}
                                </div>
                                {u.username && (
                                    <div className="text-[11px] text-gray-500">
                                        {u.username}
                                    </div>
                                )}
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}

// ============================================================
//  CONSTANTS
// ============================================================
const PORTRAIT_WIDTH_PX = 794;
const PORTRAIT_HEIGHT_PX = 1123;
const PORTRAIT_WIDTH_MM = 210;
const PORTRAIT_HEIGHT_MM = 297;

const LANDSCAPE_WIDTH_PX = 1123;
const LANDSCAPE_HEIGHT_PX = 794;
const LANDSCAPE_WIDTH_MM = 297;
const LANDSCAPE_HEIGHT_MM = 210;

const ROWS_PER_PAGE_PORTRAIT = 20;
const ROWS_PER_PAGE_LANDSCAPE = 15;

const PORTRAIT_MAX_COLUMNS = 6;

// ============================================================
// HELPERS
// ============================================================
const chunkItemsIntoPages = (items, rowsPerPage) => {
    if (!Array.isArray(items) || items.length === 0) return [[]];
    const pages = [];
    for (let i = 0; i < items.length; i += rowsPerPage) {
        pages.push(items.slice(i, i + rowsPerPage));
    }
    return pages;
};

const toIdStr = (val) => {
    if (!val) return "";
    if (typeof val === "string") return val.trim();
    if (typeof val === "object" && val._id) return String(val._id).trim();
    return String(val).trim();
};

const flattenAssignments = (assigns) => {
    if (!Array.isArray(assigns)) return [];
    const flat = [];
    assigns.forEach((group) => {
        const equipments = group.equipments || [];
        equipments.forEach((eq) => {
            if (!eq || !eq._id) return;
            flat.push({
                ...eq,
                laboratoryId: group.laboratoryId || eq.laboratoryId,
                laboratoryName: group.laboratoryName || eq.laboratoryName,
                departmentId: group.departmentId || eq.departmentId,
                departmentName: group.departmentName || eq.departmentName,
                categoryName: eq.categoryName || "",
            });
        });
    });
    return flat;
};

const buildColumns = (formData, rowsPerPage = ROWS_PER_PAGE_PORTRAIT) => {
    const cols = [
        {
            key: "index",
            label: "#",
            width: 4,
            align: "center",
            render: (_e, idx, pageNumber) =>
                (pageNumber - 1) * rowsPerPage + idx + 1,
        },
        {
            key: "code",
            label: "Code",
            width: 12,
            align: "center",
            render: (e) => e.code || e.codeNo || "N/A",
        },
    ];

    if (formData.includeSerialNumber) {
        cols.push({
            key: "SerialNumber",
            label: "Serial #",
            width: 13,
            align: "center",
            render: (e) => e.SerialNumber || "N/A",
        });
    }
    if (formData.includeBrand) {
        cols.push({
            key: "Brand",
            label: "Brand",
            width: 11,
            align: "center",
            render: (e) => e.Brand || e.name || "N/A",
        });
    }
    if (formData.includeCategory) {
        cols.push({
            key: "categoryName",
            label: "Category",
            width: 11,
            align: "center",
            render: (e) => e.categoryName || "N/A",
        });
    }
    if (formData.includeLaboratory) {
        cols.push({
            key: "laboratoryName",
            label: "Laboratory",
            width: 13,
            align: "center",
            render: (e, _idx, _pn, labName) =>
                e.laboratoryName || labName || "N/A",
        });
    }

    if (formData.includeDepartment) {
        cols.push({
            key: "departmentName",
            label: "Department",
            width: 13,
            align: "center",
            render: (e) => e.departmentName || "N/A",
        });
    }

    cols.push({
        key: "status",
        label: "Status",
        width: 8,
        align: "center",
        render: (e) => e.status || "N/A",
    });

    if (formData.includeDates) {
        cols.push({
            key: "lastMaintenanceDate",
            label: "Last Maint.",
            width: 10,
            align: "center",
            render: (e) => {
                if (!e.lastMaintenanceDate) return "N/A";
                return new Date(e.lastMaintenanceDate).toLocaleDateString(
                    undefined,
                    { year: "numeric", month: "short", day: "numeric" }
                );
            },
        });
        cols.push({
            key: "nextMaintenanceDate",
            label: "Next Maint.",
            width: 10,
            align: "center",
            render: (e) => {
                if (!e.nextMaintenanceDate) return "N/A";
                return new Date(e.nextMaintenanceDate).toLocaleDateString(
                    undefined,
                    { year: "numeric", month: "short", day: "numeric" }
                );
            },
        });
    }

    const totalWidth = cols.reduce((sum, c) => sum + c.width, 0);
    return cols.map((c) => ({
        ...c,
        widthPct: ((c.width / totalWidth) * 100).toFixed(2),
    }));
};

// ============================================================
//  STATIC PDF PAGE
// ============================================================
function EquipmentReportPdfPage({
    pageItems,
    pageNumber,
    totalPages,
    formData,
    labName,
    emptyRowCount = 0,
    orientation = "portrait",
}) {
    const isLandscape = orientation === "landscape";

    const WIDTH_PX = isLandscape ? LANDSCAPE_WIDTH_PX : PORTRAIT_WIDTH_PX;
    const HEIGHT_PX = isLandscape ? LANDSCAPE_HEIGHT_PX : PORTRAIT_HEIGHT_PX;
    const ROWS_PER_PAGE = isLandscape
        ? ROWS_PER_PAGE_LANDSCAPE
        : ROWS_PER_PAGE_PORTRAIT;

    const columns = buildColumns(formData, ROWS_PER_PAGE);

    return (
        <div
            className="pdf-page bg-white"
            style={{
                width: `${WIDTH_PX}px`,
                height: `${HEIGHT_PX}px`,
                minWidth: `${WIDTH_PX}px`,
                maxWidth: `${WIDTH_PX}px`,
                minHeight: `${HEIGHT_PX}px`,
                maxHeight: `${HEIGHT_PX}px`,
                padding: "35px",
                overflow: "hidden",
                boxSizing: "border-box",
                color: "#000",
                fontFamily:
                    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                background: "#ffffff",
                display: "flex",
                flexDirection: "column",
            }}
        >
            <header className="border border-black shrink-0">
                <div
                    className={`grid grid-cols-12 ${isLandscape ? "min-h-[90px]" : "min-h-[110px]"
                        }`}
                >
                    <div className="col-span-3 border-r border-black flex flex-col items-center justify-center text-center px-2 py-2">
                        <img
                            src={bispulogo}
                            alt="BiPSU Logo"
                            crossOrigin="anonymous"
                            className={`${isLandscape
                                ? "w-[70px] h-[70px]"
                                : "w-[85px] h-[85px]"
                                } object-contain mb-1`}
                        />
                    </div>

                    <div className="col-span-6 border-r border-black flex flex-col">
                        <div className="flex-1 border-b border-black px-2 py-1 flex flex-col justify-center">
                            <div className="text-center text-[11px] font-bold leading-tight">
                                Republic of the Philippines
                            </div>
                        </div>
                        <div className="flex-1 border-b border-black px-2 py-1 flex flex-col justify-center">
                            <div className="text-center text-[10px] font-bold leading-tight">
                                Biliran Province
                            </div>
                        </div>
                        <div className="flex-1 border-b border-black px-2 py-1 flex flex-col justify-center">
                            <div className="text-center text-[10px] font-bold leading-tight">
                                Naval, Biliran
                            </div>
                        </div>
                        <div className="flex-1 px-2 py-1 flex flex-col justify-center">
                            <div className="text-center text-[11px] font-bold leading-tight break-words uppercase">
                                {formData.title || "EQUIPMENT INVENTORY REPORT"}
                            </div>
                        </div>
                    </div>

                    <div className="col-span-3 flex flex-col text-[9px]">
                        <div className="flex-1 border-b border-black px-1.5 py-1 flex flex-col justify-center">
                            <span className="leading-tight">Report Type:</span>
                            <span className="block text-center font-bold text-[10px] leading-tight break-words uppercase">
                                {formData.reportType}
                            </span>
                        </div>
                        <div className="flex-1 border-b border-black px-1.5 py-1 flex items-center justify-between leading-tight">
                            <span>Page:</span>
                            <span className="font-bold">
                                {pageNumber} of {totalPages}
                            </span>
                        </div>
                        <div className="flex-1 border-b border-black px-1.5 py-1 flex flex-col justify-center">
                            <span className="leading-tight">Generated:</span>
                            <span className="block text-center font-bold leading-tight">
                                {new Date().toLocaleDateString()}
                            </span>
                        </div>
                        <div className="flex-1 px-1.5 py-1 flex flex-col justify-center">
                            <span className="leading-tight">Format:</span>
                            <span className="block text-center font-bold leading-tight uppercase">
                                {isLandscape ? "LANDSCAPE" : "PORTRAIT"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="border-t border-black px-2 py-2 flex items-center justify-center gap-2 bg-slate-50">
                    <span className="text-[11px] font-bold">
                        SCHOOL/OFFICE OF
                    </span>
                    <span
                        className="border-b border-black text-center font-bold text-[11px] px-2"
                        style={{
                            minWidth: "260px",
                            display: "inline-block",
                            paddingBottom: "2px",
                        }}
                    >
                        {labName || "\u00A0"}
                    </span>
                </div>
            </header>

            <div className="mt-3 mb-2 grid grid-cols-3 gap-2 text-[9px] bg-slate-100 p-2 rounded shrink-0">
                <div>
                    <strong>Status:</strong> {formData.status || "All"}
                </div>
                <div>
                    <strong>Total:</strong> {formData.totalRecords}
                </div>
                <div>
                    <strong>Prepared By:</strong> {formData.preparedBy || "—"}
                </div>
                <div>
                    <strong>Date From:</strong> {formData.dateFrom || "—"}
                </div>
                <div>
                    <strong>Date To:</strong> {formData.dateTo || "—"}
                </div>
                <div>
                    <strong>Report Type:</strong>{" "}
                    <span className="uppercase">{formData.reportType}</span>
                </div>
            </div>

            <table
                className="w-full border-collapse border border-black table-fixed"
                style={{ tableLayout: "fixed", width: "100%" }}
            >
                <colgroup>
                    {columns.map((col) => (
                        <col
                            key={col.key}
                            style={{ width: `${col.widthPct}%` }}
                        />
                    ))}
                </colgroup>

                <thead>
                    <tr className="text-[8px] font-bold text-center bg-slate-100">
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                className="border border-black px-0.5 py-1 break-words"
                            >
                                {col.label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {pageItems.map((e, idx) => (
                        <tr
                            key={e._id || e.id || idx}
                            className="text-[8px] text-center h-[28px]"
                        >
                            {columns.map((col) => (
                                <td
                                    key={col.key}
                                    className={`border border-black px-0.5 py-0.5 break-words ${col.key === "code" ||
                                        col.key === "SerialNumber"
                                        ? "font-mono"
                                        : ""
                                        }`}
                                >
                                    {col.render(e, idx, pageNumber, labName)}
                                </td>
                            ))}
                        </tr>
                    ))}

                    {Array.from({ length: emptyRowCount }).map((_, i) => (
                        <tr key={`empty-${i}`} className="h-[28px]">
                            {columns.map((col) => (
                                <td
                                    key={`empty-${i}-${col.key}`}
                                    className="border border-black"
                                />
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>

            {formData.remarks && (
                <div className="mt-3 p-2 bg-yellow-50 border-l-4 border-yellow-500 text-[9px] shrink-0">
                    <strong className="uppercase">Remarks:</strong>{" "}
                    {formData.remarks}
                </div>
            )}

            <div className="mt-auto pt-4 grid grid-cols-2 gap-12 text-[10px] shrink-0">
                <div>
                    <div className="mb-6 font-medium">Prepared By:</div>
                    <div className="border-b border-black text-center font-bold text-[10px] min-h-[20px]">
                        {formData.preparedBy || "\u00A0"}
                    </div>
                </div>
                <div>
                    <div className="mb-6 font-medium">Approved By:</div>
                    <div className="border-b border-black text-center font-bold text-[10px] min-h-[20px]">
                        &nbsp;
                    </div>
                </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-200 text-center text-[8px] text-slate-400 shrink-0">
                Auto-generated by Equipment Maintenance Management System
            </div>
        </div>
    );
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function EquipmentReportModal({
    isOpen,
    onClose,
    equipmentData = [],
    laboratories = [],
    departments = [],
    defaultPreparedBy = "",
}) {
    const { departmentDropdown, dropdownLoading } =
        useContext(DepartmentDisplayContext);
    const { incharges, inchargesLoading } = useContext(UserDataContext);

    const {
        GetLaboratoryByDepartment,
        laboratoriesByDepartment,
        loadingByDepartment,
    } = useContext(LaboratoryContext);

    const { displayAssign } = useContext(AddAssignContext);

    // ==========================================
    // STATE
    // ==========================================
    const [reportForm, setReportForm] = useState({
        title: "Equipment Inventory Report",
        reportType: "inventory",
        department: "",
        laboratory: "",
        status: "",
        dateFrom: "",
        dateTo: "",
        includeSerialNumber: true,
        includeBrand: true,
        includeCategory: true,
        includeLaboratory: true,
        includeDepartment: false,
        includeDates: true,
        preparedBy: defaultPreparedBy,
        remarks: "",
    });

    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    const [pdfPreviewData, setPdfPreviewData] = useState([]);
    const [showPDFPreview, setShowPDFPreview] = useState(false);
    const [previewBlobUrl, setPreviewBlobUrl] = useState(null);
    const pdfContainerRef = useRef(null);

    const [fetchedEquipment, setFetchedEquipment] = useState([]);
    const [fetchingEquipment, setFetchingEquipment] = useState(false);

    // Toast state
    const [toast, setToast] = useState(null);

    const showToast = (type, title, message) => {
        setToast({ type, title, message });
    };

    // ==========================================
    // EFFECTS
    // ==========================================
    useEffect(() => {
        if (defaultPreparedBy) {
            setReportForm((prev) => ({
                ...prev,
                preparedBy: prev.preparedBy || defaultPreparedBy,
            }));
        }
    }, [defaultPreparedBy]);

    useEffect(() => {
        return () => {
            if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
        };
    }, [previewBlobUrl]);

    useEffect(() => {
        if (isOpen) {
            setShowPDFPreview(false);
            setPdfPreviewData([]);
            if (previewBlobUrl) {
                URL.revokeObjectURL(previewBlobUrl);
                setPreviewBlobUrl(null);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    useEffect(() => {
        if (!reportForm.department) return;
        GetLaboratoryByDepartment(reportForm.department, { silent: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reportForm.department]);

    // AUTO-FETCH EQUIPMENT — with dateFrom/dateTo (server-side)
    useEffect(() => {
        if (!isOpen) return;

        const hasAnyFilter =
            !!reportForm.department ||
            !!reportForm.laboratory ||
            !!reportForm.dateFrom ||
            !!reportForm.dateTo;

        if (!hasAnyFilter) {
            setFetchedEquipment([]);
            return;
        }

        let cancelled = false;

        const fetchEquipment = async () => {
            setFetchingEquipment(true);
            try {
                console.log("📤 Fetching equipment with filters:", {
                    department: reportForm.department || "(none)",
                    laboratory: reportForm.laboratory || "(none)",
                    dateFrom: reportForm.dateFrom || "(none)",
                    dateTo: reportForm.dateTo || "(none)",
                });

                const result = await displayAssign({
                    department: reportForm.department,
                    laboratory: reportForm.laboratory,
                    dateFrom: reportForm.dateFrom,
                    dateTo: reportForm.dateTo,
                    page: 1,
                    limit: 1000,
                });

                if (cancelled) return;

                if (result?.data) {
                    const flat = flattenAssignments(result.data);
                    console.log(
                        "📦 Fetched & flattened:",
                        flat.length,
                        "equipment items"
                    );
                    setFetchedEquipment(flat);
                } else {
                    setFetchedEquipment([]);
                }
            } catch (err) {
                console.error("❌ Failed to fetch equipment:", err);
                if (!cancelled) setFetchedEquipment([]);
            } finally {
                if (!cancelled) setFetchingEquipment(false);
            }
        };

        fetchEquipment();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        isOpen,
        reportForm.department,
        reportForm.laboratory,
        reportForm.dateFrom,
        reportForm.dateTo,
    ]);

    // ==========================================
    // HELPERS
    // ==========================================
    const handleReportChange = (field, value) => {
        setReportForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleDepartmentChange = (value) => {
        setReportForm((prev) => ({
            ...prev,
            department: value,
            laboratory: "",
        }));
    };

    const laboratoryList = useCallback(() => {
        if (reportForm.department) {
            return laboratoriesByDepartment || [];
        }
        return laboratories || [];
    }, [reportForm.department, laboratoriesByDepartment, laboratories]);

    const getEquipmentSource = useCallback(() => {
        const hasFilter =
            reportForm.department ||
            reportForm.laboratory ||
            reportForm.dateFrom ||
            reportForm.dateTo;

        if (hasFilter && fetchedEquipment.length > 0) {
            return fetchedEquipment;
        }
        return equipmentData || [];
    }, [
        reportForm.department,
        reportForm.laboratory,
        reportForm.dateFrom,
        reportForm.dateTo,
        fetchedEquipment,
        equipmentData,
    ]);

    // ==========================================
    // FILTER LOGIC
    // ==========================================
    const getFilteredData = useCallback(() => {
        const source = getEquipmentSource();

        if (!Array.isArray(source)) {
            console.warn("⚠️ Source is not an array:", source);
            return [];
        }

        let filtered = [...source];

        const hasDepartment = Boolean(reportForm.department);
        const hasLaboratory = Boolean(reportForm.laboratory);

        const matchesDepartment = (e) => {
            const target = toIdStr(reportForm.department);
            return (
                toIdStr(e.departmentId) === target ||
                toIdStr(e.department_id) === target ||
                toIdStr(e.deptId) === target ||
                toIdStr(e.department) === target ||
                toIdStr(e.department?._id) === target
            );
        };

        const matchesLaboratory = (e) => {
            const target = toIdStr(reportForm.laboratory);
            return (
                toIdStr(e.laboratoryId) === target ||
                toIdStr(e.laboratory_id) === target ||
                toIdStr(e.labId) === target ||
                toIdStr(e.laboratory) === target ||
                toIdStr(e.laboratory?._id) === target
            );
        };

        if (hasDepartment && hasLaboratory) {
            filtered = filtered.filter(
                (e) => matchesDepartment(e) && matchesLaboratory(e)
            );
        } else if (hasDepartment) {
            filtered = filtered.filter(matchesDepartment);
        } else if (hasLaboratory) {
            filtered = filtered.filter(matchesLaboratory);
        }

        // Status
        if (reportForm.status) {
            const statusTarget = reportForm.status.trim().toLowerCase();
            filtered = filtered.filter(
                (e) => (e.status || "").trim().toLowerCase() === statusTarget
            );
        }

        // Date filters — fallback only
        if (reportForm.dateFrom && fetchedEquipment.length === 0) {
            const from = new Date(reportForm.dateFrom);
            from.setHours(0, 0, 0, 0);
            filtered = filtered.filter((e) => {
                if (!e.lastMaintenanceDate) return false;
                const d = new Date(e.lastMaintenanceDate);
                return !isNaN(d.getTime()) && d >= from;
            });
        }

        if (reportForm.dateTo && fetchedEquipment.length === 0) {
            const to = new Date(reportForm.dateTo);
            to.setHours(23, 59, 59, 999);
            filtered = filtered.filter((e) => {
                if (!e.lastMaintenanceDate) return false;
                const d = new Date(e.lastMaintenanceDate);
                return !isNaN(d.getTime()) && d <= to;
            });
        }

        // Defective
        if (reportForm.reportType === "defective") {
            const defectiveStatuses = [
                "defective",
                "missing",
                "not available",
            ];
            filtered = filtered.filter((e) =>
                defectiveStatuses.includes(
                    (e.status || "").trim().toLowerCase()
                )
            );
        }

        console.log("🔍 getFilteredData:", {
            source: source === fetchedEquipment ? "fetched (server-side)" : "prop (client-side)",
            totalInput: source.length,
            afterFilter: filtered.length,
            filters: {
                department: reportForm.department || "(none)",
                laboratory: reportForm.laboratory || "(none)",
                status: reportForm.status || "(none)",
                dateFrom: reportForm.dateFrom || "(none)",
                dateTo: reportForm.dateTo || "(none)",
                reportType: reportForm.reportType,
            },
        });

        return filtered;
    }, [getEquipmentSource, fetchedEquipment, reportForm]);

    // ==========================================
    // COMPUTED
    // ==========================================
    const previewColumns = buildColumns(reportForm);
    const columnCount = previewColumns.length;

    const isLandscape = columnCount > PORTRAIT_MAX_COLUMNS;
    const orientation = isLandscape ? "landscape" : "portrait";

    const currentWidthPx = isLandscape
        ? LANDSCAPE_WIDTH_PX
        : PORTRAIT_WIDTH_PX;
    const currentHeightPx = isLandscape
        ? LANDSCAPE_HEIGHT_PX
        : PORTRAIT_HEIGHT_PX;
    const currentWidthMm = isLandscape
        ? LANDSCAPE_WIDTH_MM
        : PORTRAIT_WIDTH_MM;
    const currentHeightMm = isLandscape
        ? LANDSCAPE_HEIGHT_MM
        : PORTRAIT_HEIGHT_MM;
    const rowsPerPage = isLandscape
        ? ROWS_PER_PAGE_LANDSCAPE
        : ROWS_PER_PAGE_PORTRAIT;

    // ==========================================
    // PREVIEW PDF
    // ==========================================
    const handlePreviewPDF = useCallback(async () => {
        const filtered = getFilteredData();

        if (filtered.length === 0) {
            const source = getEquipmentSource();
            if (source.length === 0) {
                showToast(
                    "error",
                    "No Data",
                    "No equipment data available.\n\nPlease check your filters or try again."
                );
            } else {
                showToast(
                    "error",
                    "No Matching Records",
                    `Total available: ${source.length}\nPlease adjust your filters and try again.`
                );
            }
            return;
        }

        setPdfPreviewData(filtered);
        setIsGeneratingPDF(true);

        await new Promise((r) => setTimeout(r, 1200));

        try {
            const container = pdfContainerRef.current;
            if (!container) throw new Error("PDF container not found");

            const pageNodes = Array.from(
                container.querySelectorAll(".pdf-page")
            );
            if (pageNodes.length === 0) throw new Error("No pages to export");

            if (document.fonts?.ready) await document.fonts.ready;

            const pdf = new jsPDF({
                orientation,
                unit: "mm",
                format: "a4",
                compress: true,
            });

            for (let i = 0; i < pageNodes.length; i++) {
                const canvas = await html2canvas(pageNodes[i], {
                    scale: 2,
                    width: currentWidthPx,
                    height: currentHeightPx,
                    windowWidth: currentWidthPx,
                    windowHeight: currentHeightPx,
                    x: 0,
                    y: 0,
                    scrollX: 0,
                    scrollY: 0,
                    backgroundColor: "#ffffff",
                    useCORS: true,
                    allowTaint: false,
                    logging: false,
                });

                const image = canvas.toDataURL("image/png", 1.0);
                if (i > 0) pdf.addPage();
                pdf.addImage(
                    image,
                    "PNG",
                    0,
                    0,
                    currentWidthMm,
                    currentHeightMm,
                    undefined,
                    "FAST"
                );
            }

            const blob = pdf.output("blob");
            const url = URL.createObjectURL(blob);

            if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);

            setPreviewBlobUrl(url);
            setShowPDFPreview(true);

            showToast(
                "success",
                "PDF Generated",
                `${filtered.length} record${filtered.length !== 1 ? "s" : ""} • ${pageNodes.length} page${pageNodes.length !== 1 ? "s" : ""} • ${orientation.toUpperCase()}`
            );
        } catch (err) {
            console.error("PDF preview error:", err);
            showToast(
                "error",
                "PDF Generation Failed",
                err.message || "Something went wrong. Please try again."
            );
        } finally {
            setIsGeneratingPDF(false);
        }
    }, [
        getFilteredData,
        getEquipmentSource,
        reportForm,
        previewBlobUrl,
        orientation,
        currentWidthPx,
        currentHeightPx,
        currentWidthMm,
        currentHeightMm,
    ]);

    // ==========================================
    // DOWNLOAD
    // ==========================================
    const handleDownloadPDF = useCallback(() => {
        if (!previewBlobUrl) return;
        const link = document.createElement("a");
        link.href = previewBlobUrl;
        const safeTitle = (reportForm.title || "Report")
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, "_");
        link.download = `${safeTitle}_${orientation}_${Date.now()}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast("success", "Downloaded", "PDF file has been downloaded successfully.");
    }, [previewBlobUrl, reportForm.title, orientation]);

    // ==========================================
    // PRINT
    // ==========================================
    const handlePrintPDF = useCallback(() => {
        if (!previewBlobUrl) return;
        const printWindow = window.open(previewBlobUrl, "_blank");
        if (printWindow) {
            printWindow.onload = () => {
                printWindow.focus();
                printWindow.print();
            };
        }
    }, [previewBlobUrl]);

    const handleBackToForm = () => {
        setShowPDFPreview(false);
        if (previewBlobUrl) {
            URL.revokeObjectURL(previewBlobUrl);
            setPreviewBlobUrl(null);
        }
        setPdfPreviewData([]);
    };

    const handleClose = () => {
        setShowPDFPreview(false);
        setPdfPreviewData([]);
        if (previewBlobUrl) {
            URL.revokeObjectURL(previewBlobUrl);
            setPreviewBlobUrl(null);
        }
        if (onClose) onClose();
    };

    // ==========================================
    // COMPUTED
    // ==========================================
    const pdfPages = chunkItemsIntoPages(pdfPreviewData, rowsPerPage);
    const totalPdfPages = pdfPages.length;

    const labNameForReport = (() => {
        if (reportForm.laboratory) {
            const fromContext = (laboratoriesByDepartment || []).find(
                (l) => l._id === reportForm.laboratory
            );
            if (fromContext) return fromContext.LaboratoryName || "N/A";

            const fromProp = (laboratories || []).find(
                (l) => l._id === reportForm.laboratory
            );
            return fromProp?.LaboratoryName || "N/A";
        }

        if (reportForm.department) {
            const dept = (departmentDropdown || departments || []).find(
                (d) => d._id === reportForm.department
            );
            return dept?.DepartmentName
                ? `All Laboratories in ${dept.DepartmentName}`
                : "All Laboratories (in selected department)";
        }

        return "All Laboratories";
    })();

    if (!isOpen) return null;

    // ==========================================
    // RENDER
    // ==========================================
    return (
        <>
            {/* TOAST */}
            <Toast toast={toast} onClose={() => setToast(null)} />

            {/* HIDDEN PDF RENDER CONTAINER */}
            <div
                ref={pdfContainerRef}
                style={{
                    position: "fixed",
                    left: "-10000px",
                    top: 0,
                    pointerEvents: "none",
                    zIndex: -1,
                }}
            >
                {pdfPreviewData.length > 0 &&
                    pdfPages.map((pageItems, idx) => {
                        const emptyRowCount = Math.max(
                            0,
                            rowsPerPage - pageItems.length
                        );
                        return (
                            <EquipmentReportPdfPage
                                key={`pdf-page-${idx}`}
                                pageItems={pageItems}
                                pageNumber={idx + 1}
                                totalPages={totalPdfPages}
                                formData={{
                                    ...reportForm,
                                    totalRecords: pdfPreviewData.length,
                                }}
                                labName={labNameForReport}
                                emptyRowCount={emptyRowCount}
                                orientation={orientation}
                            />
                        );
                    })}
            </div>

            {/* MODAL */}
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
                <div
                    className={`bg-white rounded-2xl shadow-2xl w-full ${showPDFPreview ? "max-w-6xl" : "max-w-2xl"
                        } max-h-[95vh] overflow-hidden flex flex-col`}
                >
                    {/* HEADER */}
                    <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-t-2xl flex justify-between items-center flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <FileText className="w-6 h-6" />
                            <div>
                                <h3 className="text-lg font-bold">
                                    {showPDFPreview
                                        ? "PDF Preview"
                                        : "Generate Report"}
                                </h3>
                                <p className="text-xs text-blue-100">
                                    {showPDFPreview
                                        ? `${pdfPreviewData.length} records • ${totalPdfPages} page${totalPdfPages > 1 ? "s" : ""} • ${orientation.toUpperCase()}`
                                        : "Select details for your PDF report"}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleClose}
                            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* ===== FORM VIEW ===== */}
                    {!showPDFPreview && (
                        <>
                            <div className="p-6 space-y-5 overflow-y-auto flex-1">
                                {/* Orientation Banner */}
                                <div
                                    className={`flex items-center gap-3 p-3 rounded-xl border-2 ${isLandscape
                                        ? "bg-amber-50 border-amber-200"
                                        : "bg-blue-50 border-blue-200"
                                        }`}
                                >
                                    <div
                                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${isLandscape
                                            ? "bg-amber-100 text-amber-700"
                                            : "bg-blue-100 text-blue-700"
                                            }`}
                                    >
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1">
                                        <div
                                            className={`text-sm font-bold ${isLandscape
                                                ? "text-amber-900"
                                                : "text-blue-900"
                                                }`}
                                        >
                                            {isLandscape
                                                ? "Landscape Orientation"
                                                : "Portrait Orientation"}
                                        </div>
                                        <div
                                            className={`text-xs ${isLandscape
                                                ? "text-amber-700"
                                                : "text-blue-700"
                                                }`}
                                        >
                                            {columnCount} column
                                            {columnCount !== 1 ? "s" : ""}{" "}
                                            selected
                                            {isLandscape
                                                ? " (7+ columns → Landscape)"
                                                : " (≤6 columns → Portrait)"}
                                        </div>
                                    </div>
                                    <span
                                        className={`text-[10px] font-bold px-2 py-1 rounded-full ${isLandscape
                                            ? "bg-amber-200 text-amber-900"
                                            : "bg-blue-200 text-blue-900"
                                            }`}
                                    >
                                        {isLandscape ? "LANDSCAPE" : "PORTRAIT"}
                                    </span>
                                </div>

                                {/* Dynamic equipment count */}
                                <div className="text-[11px] text-gray-500 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                                    📦{" "}
                                    {fetchingEquipment ? (
                                        <>
                                            <Loader2 className="w-3 h-3 inline animate-spin mr-1" />
                                            Fetching equipment...
                                        </>
                                    ) : (
                                        <>
                                            <strong>
                                                {getEquipmentSource().length}
                                            </strong>{" "}
                                            equipment record
                                            {getEquipmentSource().length !== 1
                                                ? "s"
                                                : ""}{" "}
                                            {reportForm.department ||
                                                reportForm.laboratory ||
                                                reportForm.dateFrom ||
                                                reportForm.dateTo
                                                ? "(filtered)"
                                                : "available"}
                                            {(reportForm.dateFrom ||
                                                reportForm.dateTo) && (
                                                    <span className="block mt-0.5 text-[10px] text-blue-600">
                                                        📅{" "}
                                                        {reportForm.dateFrom ||
                                                            "any"}
                                                        {" → "}
                                                        {reportForm.dateTo ||
                                                            "any"}
                                                    </span>
                                                )}
                                        </>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                        Report Title
                                    </label>
                                    <input
                                        type="text"
                                        value={reportForm.title}
                                        onChange={(e) =>
                                            handleReportChange(
                                                "title",
                                                e.target.value
                                            )
                                        }
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                            focus:ring-2 focus:ring-blue-500 outline-none"
                                        placeholder="e.g. Equipment Inventory Report"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                        Report Type
                                    </label>
                                    <select
                                        value={reportForm.reportType}
                                        onChange={(e) =>
                                            handleReportChange(
                                                "reportType",
                                                e.target.value
                                            )
                                        }
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                            focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                    >
                                        <option value="inventory">
                                            Equipment Inventory
                                        </option>
                                        <option value="defective">
                                            Defective Equipment
                                        </option>
                                    </select>
                                </div>

                                {/* Department + Laboratory */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            Department
                                        </label>
                                        <select
                                            value={reportForm.department}
                                            onChange={(e) =>
                                                handleDepartmentChange(
                                                    e.target.value
                                                )
                                            }
                                            disabled={dropdownLoading}
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                                focus:ring-2 focus:ring-blue-500 outline-none bg-white
                                                disabled:bg-gray-100 disabled:cursor-not-allowed"
                                        >
                                            <option value="">
                                                {dropdownLoading
                                                    ? "Loading departments..."
                                                    : "All Departments"}
                                            </option>
                                            {(departmentDropdown ||
                                                departments ||
                                                []).map((d, i) => (
                                                    <option
                                                        key={d._id || `dept-${i}`}
                                                        value={d._id}
                                                    >
                                                        {d.DepartmentName}
                                                    </option>
                                                ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            Laboratory
                                        </label>
                                        <select
                                            value={reportForm.laboratory}
                                            onChange={(e) =>
                                                handleReportChange(
                                                    "laboratory",
                                                    e.target.value
                                                )
                                            }
                                            disabled={
                                                !reportForm.department ||
                                                loadingByDepartment
                                            }
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                                focus:ring-2 focus:ring-blue-500 outline-none bg-white
                                                disabled:bg-gray-100 disabled:cursor-not-allowed"
                                        >
                                            <option value="">
                                                {!reportForm.department
                                                    ? "Select department first"
                                                    : loadingByDepartment
                                                        ? "Loading laboratories..."
                                                        : laboratoryList()
                                                            .length === 0
                                                            ? "No laboratories found"
                                                            : "All Laboratories"}
                                            </option>
                                            {laboratoryList().map((lab) => (
                                                <option
                                                    key={lab._id}
                                                    value={lab._id}
                                                >
                                                    {lab.LaboratoryName}
                                                </option>
                                            ))}
                                        </select>
                                        {reportForm.department && (
                                            <p className="mt-1 text-[11px] text-gray-500">
                                                {loadingByDepartment
                                                    ? "Fetching laboratories..."
                                                    : `${laboratoryList().length} laborator${laboratoryList().length === 1 ? "y" : "ies"} found`}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Status */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                        Status
                                    </label>
                                    <select
                                        value={reportForm.status}
                                        onChange={(e) =>
                                            handleReportChange(
                                                "status",
                                                e.target.value
                                            )
                                        }
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                            focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                    >
                                        <option value="">All Status</option>
                                        <option value="Available">Available</option>
                                        <option value="Not Available">
                                            Not Available
                                        </option>
                                        <option value="Defective">Defective</option>
                                        <option value="Missing">Missing</option>
                                        <option value="Fixed">Fixed</option>
                                        <option value="Found">Found</option>
                                    </select>
                                </div>

                                {/* Date Range */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            Date From{" "}
                                            <span className="text-[10px] text-blue-600 font-normal">
                                                (server-side)
                                            </span>
                                        </label>
                                        <input
                                            type="date"
                                            value={reportForm.dateFrom}
                                            onChange={(e) =>
                                                handleReportChange(
                                                    "dateFrom",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                                focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            Date To{" "}
                                            <span className="text-[10px] text-blue-600 font-normal">
                                                (server-side)
                                            </span>
                                        </label>
                                        <input
                                            type="date"
                                            value={reportForm.dateTo}
                                            onChange={(e) =>
                                                handleReportChange(
                                                    "dateTo",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                                focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Columns to Include
                                    </label>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {[
                                            {
                                                key: "includeSerialNumber",
                                                label: "Serial Number",
                                            },
                                            {
                                                key: "includeBrand",
                                                label: "Brand",
                                            },
                                            {
                                                key: "includeCategory",
                                                label: "Category",
                                            },
                                            {
                                                key: "includeLaboratory",
                                                label: "Laboratory",
                                            },
                                            {
                                                key: "includeDepartment",
                                                label: "Department",
                                            },
                                            {
                                                key: "includeDates",
                                                label: "Maintenance Dates",
                                            },
                                        ].map((col) => (
                                            <label
                                                key={col.key}
                                                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200
                                                    hover:bg-blue-50 cursor-pointer transition-colors"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        reportForm[col.key]
                                                    }
                                                    onChange={(e) =>
                                                        handleReportChange(
                                                            col.key,
                                                            e.target.checked
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="text-xs font-medium text-gray-700">
                                                    {col.label}
                                                </span>
                                            </label>
                                        ))}
                                    </div>

                                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                        <div className="text-[11px] font-semibold text-blue-700 mb-1.5">
                                            Column Preview ({columnCount}{" "}
                                            column{columnCount !== 1 ? "s" : ""}):
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {previewColumns.map((col) => (
                                                <span
                                                    key={col.key}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px]
                                                        bg-white text-blue-700 rounded-md border border-blue-200 font-medium"
                                                >
                                                    {col.label}
                                                    <span className="text-blue-400">
                                                        ({col.widthPct}%)
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Prepared By — autocomplete from incharges */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                        Prepared By
                                    </label>
                                    <PreparedByCombobox
                                        value={reportForm.preparedBy}
                                        onChange={(val) =>
                                            handleReportChange("preparedBy", val)
                                        }
                                        options={incharges}
                                        loading={inchargesLoading}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                        Remarks (Optional)
                                    </label>
                                    <textarea
                                        value={reportForm.remarks}
                                        onChange={(e) =>
                                            handleReportChange(
                                                "remarks",
                                                e.target.value
                                            )
                                        }
                                        rows={3}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm
                                            focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                                        placeholder="Additional notes..."
                                    />
                                </div>
                            </div>

                            <div className="bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-end gap-3 border-t flex-shrink-0">
                                <button
                                    onClick={handleClose}
                                    className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-700
                                        bg-white border border-gray-300 hover:bg-gray-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handlePreviewPDF}
                                    disabled={
                                        isGeneratingPDF || fetchingEquipment
                                    }
                                    className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white
                                        bg-blue-600 hover:bg-blue-700 flex items-center gap-2
                                        shadow-md disabled:opacity-50"
                                >
                                    {isGeneratingPDF || fetchingEquipment ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            {fetchingEquipment
                                                ? "Fetching..."
                                                : "Generating..."}
                                        </>
                                    ) : (
                                        <>
                                            <Eye className="w-4 h-4" />
                                            Preview PDF
                                        </>
                                    )}
                                </button>
                            </div>
                        </>
                    )}

                    {/* ===== PDF PREVIEW VIEW ===== */}
                    {showPDFPreview && (
                        <>
                            <div className="flex-1 overflow-hidden bg-gray-100 relative">
                                {previewBlobUrl ? (
                                    <iframe
                                        src={previewBlobUrl}
                                        title="PDF Preview"
                                        className="w-full h-full border-0"
                                        style={{ minHeight: "600px" }}
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                                    </div>
                                )}
                            </div>

                            <div className="bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-between gap-3 border-t flex-shrink-0">
                                <button
                                    onClick={handleBackToForm}
                                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700
                                        bg-white border border-gray-300 hover:bg-gray-100
                                        flex items-center gap-2"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Back to Form
                                </button>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handlePrintPDF}
                                        className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700
                                            bg-white border border-gray-300 hover:bg-gray-100
                                            flex items-center gap-2"
                                    >
                                        <Printer className="w-4 h-4" />
                                        Print
                                    </button>
                                    <button
                                        onClick={handleDownloadPDF}
                                        className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white
                                            bg-emerald-600 hover:bg-emerald-700
                                            flex items-center gap-2 shadow-md"
                                    >
                                        <Download className="w-4 h-4" />
                                        Download PDF
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}