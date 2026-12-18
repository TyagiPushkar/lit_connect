"use client"

import { useEffect, useState } from "react"
import {
  Box,
  Typography,
  CircularProgress,
  Paper,
  Button,
  Avatar,
  Card,
  CardContent,
  Grid,
  Dialog,
  TextField,
  Chip,
  Collapse,
  MenuItem,
} from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import { useParams } from "react-router-dom"
import axios from "axios"
import PaymentsIcon from "@mui/icons-material/Payments"
import ScheduleIcon from "@mui/icons-material/Schedule"
import ExpandMoreIcon from "@mui/icons-material/ExpandMore"
import ExpandLess from "@mui/icons-material/ExpandLess"
import PaymentDialog from "./PaymentDialog"
import TransactionDialog from "./TransactionDialog"
import { useAuth } from "../auth/AuthContext"
import VariableFeesDialog from "./VariableFeesDialog"
import { FEES_ROUTES, STUDENTS_ROUTES } from "../../routes";

const StudentFeesTransaction = () => {
  const { user } = useAuth()
  const { studentId } = useParams()
  const [studentData, setStudentData] = useState(null)
  const [feesData, setFeesData] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedFee, setSelectedFee] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [transactionData, setTransactionData] = useState(null)
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false)
  const [variableFees, setVariableFees] = useState([])
  const [transactionStatus, setTransactionStatus] = useState({})
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editFormData, setEditFormData] = useState(null)
  const [expandedCard, setExpandedCard] = useState(null)
  const [variableFeesDialogOpen, setVariableFeesDialogOpen] = useState(false)
  const [paidVariableFees, setPaidVariableFees] = useState([])
  const [paidVariableDialogOpen, setPaidVariableDialogOpen] = useState(false)
  const [attWriteupDialogOpen, setAttWriteupDialogOpen] = useState(false)
  const [attWriteupLoading, setAttWriteupLoading] = useState(false)
  const [attWriteupSaving, setAttWriteupSaving] = useState(false)
  const [attParticular, setAttParticular] = useState("")
  const [attHold, setAttHold] = useState("No")

  const fetchLatestAttWriteup = async () => {
    setAttWriteupLoading(true)
    try {
      const res = await axios.get(
        `${STUDENTS_ROUTES.ATTENDANCE_HOLD}?student_id=${encodeURIComponent(studentId)}`
      )
      if (res.data.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const latest = res.data.data[0]
        setAttParticular(latest.particular || "")
        const holdNorm = String(latest.hold || "").trim().toLowerCase()
        const isYes = holdNorm === "yes" || holdNorm === "1" || holdNorm === "true" || holdNorm === "hold"
        setAttHold(isYes ? "Yes" : "No")
      } else {
        setAttParticular("")
        setAttHold("No")
      }
    } catch (error) {
      console.error("Error fetching latest attendance writeup:", error)
      setAttParticular("")
      setAttHold("No")
    } finally {
      setAttWriteupLoading(false)
    }
  }

  const handleSaveAttWriteup = async () => {
    if (!attParticular.trim()) {
      alert("Particular is required.")
      return
    }
    setAttWriteupSaving(true)
    try {
      const res = await axios.post(STUDENTS_ROUTES.ATTENDANCE_HOLD, {
        student_id: studentId,
        particular: attParticular.trim(),
        hold: attHold,
      })
      if (res.data.success) {
        setAttParticular("")
        setAttHold("No")
        setAttWriteupDialogOpen(false)
      } else {
        alert(res.data.message || "Failed to save attendance writeup")
      }
    } catch (error) {
      console.error("Error saving attendance writeup:", error)
      alert("Error saving attendance writeup")
    } finally {
      setAttWriteupSaving(false)
    }
  }
  const formatDate = (datetime) => {
    if (!datetime) return "-"
    const dateObj = new Date(datetime)
    const day = String(dateObj.getDate()).padStart(2, "0")
    const month = String(dateObj.getMonth() + 1).padStart(2, "0")
    const year = dateObj.getFullYear()
    return `${day}/${month}/${year}`
  }

  // Find first unpaid installment for variable fees
  const firstDueInstallment = feesData.find((fee) => {
    const feeStatus = transactionStatus[fee.id]
    if (feeStatus?.status === "fully_paid") return false
    return true
  })

  // Get next payable installment (sequential payment logic)
  const getNextPayableInstallment = () => {
    const sortedFees = feesData
      .filter((fee) => {
        return (
          Number(fee.tution_fees) !== 0 ||
          Number(fee.exam_fees) !== 0 ||
          Number(fee.hostel_fees) !== 0 ||
          Number(fee.admission_fees) !== 0 ||
          Number(fee.prospectus_fees) !== 0 ||
          Number(fee.Scholarship) !== 0
        )
      })
      .sort((a, b) => Number(a.installment) - Number(b.installment))

    // Find first unpaid or partially paid installment
    for (const fee of sortedFees) {
      const feeStatus = transactionStatus[fee.id]
      const isFullyPaid = feeStatus?.status === "fully_paid"
      const isPartiallyPaid = feeStatus?.status === "partially_paid"
      const hasVariableFees = firstDueInstallment && fee.id === firstDueInstallment.id && variableFees.length > 0

      // If installment is not fully paid, or partially paid, or has variable fees, it can be paid
      if (!isFullyPaid || isPartiallyPaid || hasVariableFees) {
        return fee
      }
    }
    return null
  }

  const fetchStudentAndFees = async () => {
    try {
      setLoading(true)

      // Fetch student data
      const studentRes = await axios.get(
        `${STUDENTS_ROUTES.GET_STUDENT_ID}?StudentId=${studentId}`,
      )
      if (studentRes.data.success && studentRes.data.data) {
        setStudentData(studentRes.data.data)
      }

      // Fetch fees data
      const feesRes = await axios.get(
        `${FEES_ROUTES.GET_STUDENT_FEE_STRUCTURE}?StudentId=${studentId}`,
      )
      if (feesRes.data.success && feesRes.data.data) {
        const fees = feesRes.data.data
        setFeesData(fees)
        const statusMap = {}
        console.log(fees, "feesfeesfeesfeesfeesfeesfeesfees")

        // 1. Fetch transactions directly from fees_transaction via get_transaction_by_stuid.php
        let studentTransactions = []
        try {
          const transRes = await axios.get(
            `${FEES_ROUTES.GET_TRANSACTION_BY_STUID}?stu_id=${studentId}`,
          )
          if (transRes.data.success && Array.isArray(transRes.data.data)) {
            studentTransactions = transRes.data.data
          }
        } catch (err) {
          console.error("Error fetching student transactions:", err)
        }

        // Map transactions by installment
        fees.forEach((fee) => {
          const matched = studentTransactions.filter(
            (t) => Number(t.installment) === Number(fee.installment),
          )
          if (matched.length > 0) {
            statusMap[fee.id] = {
              transactions: matched,
              status: "fully_paid",
            }
          }
        })

        // 2. Also check fee.Paid for any transaction IDs not yet included (fallback/backward compatibility)
        const transactionPromises = fees
          .filter((fee) => fee.Paid && fee.Paid !== "0" && fee.Paid !== "")
          .flatMap((fee) => {
            const transactionIds = fee.Paid.split(",").map((id) => id.trim())
            return transactionIds.map(async (transactionId) => {
              if (
                statusMap[fee.id]?.transactions?.some(
                  (t) => String(t.id) === String(transactionId),
                )
              ) {
                return
              }
              try {
                const res = await axios.get(
                  `${FEES_ROUTES.GET_FEE_TRANSACTION}?id=${transactionId}`,
                )
                if (res.data.success && res.data.data) {
                  if (!statusMap[fee.id]) {
                    statusMap[fee.id] = {
                      transactions: [],
                      status: "fully_paid",
                    }
                  }
                  statusMap[fee.id].transactions.push(res.data.data)
                }
              } catch (err) {
                console.error("Error fetching transaction:", err)
              }
            })
          })

        await Promise.all(transactionPromises)
        await fetchPaidVariableFees()

        // Sort transactions and determine status and balance
        fees.forEach((fee) => {
          if (statusMap[fee.id]?.transactions?.length > 0) {
            statusMap[fee.id].transactions.sort((a, b) => Number(a.id) - Number(b.id))
            const latestTransaction =
              statusMap[fee.id].transactions[statusMap[fee.id].transactions.length - 1]

            const feeBaseTotal =
              Number(fee.tution_fees || 0) +
              Number(fee.exam_fees || 0) +
              Number(fee.hostel_fees || 0) +
              Number(fee.admission_fees || 0) +
              Number(fee.prospectus_fees || 0) -
              Number(fee.Scholarship || 0)

            const totalPaid = statusMap[fee.id].transactions.reduce(
              (sum, t) => sum + Number(t.deposit_amount || 0),
              0,
            )

            const remaining = Math.max(0, feeBaseTotal - totalPaid)
            const isPartiallyPaid = remaining > 0 && totalPaid > 0

            statusMap[fee.id].status = isPartiallyPaid
              ? "partially_paid"
              : remaining === 0 && totalPaid > 0
                ? "fully_paid"
                : Number(latestTransaction.balance_amount) > 0
                  ? "partially_paid"
                  : "fully_paid"

            statusMap[fee.id].currentBalance = isPartiallyPaid
              ? remaining
              : Number(latestTransaction.balance_amount || 0)
          }
        })

        setTransactionStatus(statusMap)
      }

      // Fetch variable fees
      const variableRes = await axios.get(
        `${FEES_ROUTES.VARIABLE}?student_id=${studentId}`,
      )
      if (variableRes.data.success && variableRes.data.data) {
        const unpaidVariableFees = variableRes.data.data.filter((vf) => !vf.Paid || vf.Paid === "0" || vf.Paid === "")
        setVariableFees(unpaidVariableFees)
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      alert("Failed to fetch student or fee data.")
    } finally {
      setLoading(false)
    }
  }

  const fetchPaidVariableFees = async () => {
    try {
      const res = await axios.get(
        `${FEES_ROUTES.GET_VARIABLE_BY_STUDENT_ID}?student_id=${studentId}`
      )
      if (res.data.success && res.data.data) {
        setPaidVariableFees(res.data.data)
      }
    } catch (err) {
      console.error("Error fetching paid variable fees:", err)
    }
  }

  useEffect(() => {
    fetchStudentAndFees()
  }, [studentId])

  const handleOpenDialog = (fee) => {
    setSelectedFee(fee)
    setDialogOpen(true)
  }

  const handleEditClick = (fee) => {
    setEditFormData({
      id: fee.id,
      StudentId: studentId,
      installment: fee.installment,
      tution_fees: fee.tution_fees,
      exam_fees: fee.exam_fees,
      hostel_fees: fee.hostel_fees,
      admission_fees: fee.admission_fees,
      prospectus_fees: fee.prospectus_fees,
      Scholarship: fee.Scholarship,
      Paid: 0,
      Total_variable: fee.Total_variable || "0",
      due_date: fee.due_date,
    })
    setEditDialogOpen(true)
  }

  const handleEditSubmit = async () => {
    try {
      setLoading(true)
      const response = await axios.post(
        FEES_ROUTES.EDIT_STUDENT_FEE_STRUCTURE,
        editFormData,
      )
      if (response.data.success) {
        alert("Fee structure updated successfully!")
        fetchStudentAndFees()
        setEditDialogOpen(false)
      } else {
        alert(response.data.message || "Failed to update fee structure")
      }
    } catch (error) {
      console.error("Error updating fee structure:", error)
      alert("An error occurred while updating the fee structure")
    } finally {
      setLoading(false)
    }
  }

  const handleCardExpand = (feeId) => {
    setExpandedCard(expandedCard === feeId ? null : feeId)
  }

  if (loading) return <CircularProgress sx={{ mt: 5 }} />

  if (!studentData) {
    return (
      <Box sx={{ textAlign: "center", mt: 5 }}>
        <Typography variant="h6" color="error">
          Student not found.
        </Typography>
      </Box>
    )
  }

  const nextPayableInstallment = getNextPayableInstallment()

  const sortedFees = feesData
    .filter((fee) => {
      return (
        Number(fee.tution_fees) !== 0 ||
        Number(fee.exam_fees) !== 0 ||
        Number(fee.hostel_fees) !== 0 ||
        Number(fee.admission_fees) !== 0 ||
        Number(fee.prospectus_fees) !== 0 ||
        Number(fee.Scholarship) !== 0
      )
    })
    .sort((a, b) => Number(a.installment) - Number(b.installment))
  const handleOpenVariableFeesDialog = () => {
    setVariableFeesDialogOpen(true)
  }
  return (
    <Box sx={{ p: 2, backgroundColor: "#fff" }}>
      {/* Student Info */}
      <Paper
        sx={{
          p: 4,
          mb: 3,
          borderRadius: 3,
          boxShadow: 4,
          position: "relative",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#f9f9f9",
        }}
      >
        <Button onClick={() => window.history.back()} sx={{ position: "absolute", top: 5, left: -6 }}>
          <ArrowBackIcon />
        </Button>
        <Avatar
          src={studentData.Photo}
          alt={studentData.CandidateName}
          sx={{ width: 120, height: 120, borderRadius: "8px", marginLeft: 3 }}
        />
        <Box sx={{ flex: 1, marginLeft: 3 }}>
          <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
            {studentData.CandidateName}
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            <strong>Course:</strong> {studentData.Course}
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            <strong>Student Id:</strong> {studentId}
          </Typography>
        </Box>
        <Box sx={{ flex: 1, marginLeft: 3 }}>
          {/* <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
            {studentData.CandidateName}
          </Typography> */}
          <Typography variant="subtitle1" color="textSecondary">
            <strong>Phone:</strong> {studentData.StudentContactNo}
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            <strong>Session:</strong> {studentData.Session}
          </Typography>
        </Box>

        {user && user.role === "HR" && (
          <Box sx={{ mb: 3, mr: 2, display: "flex", gap: 2 }}>
            <Button
              variant="contained"
              onClick={() => {
                fetchLatestAttWriteup()
                setAttWriteupDialogOpen(true)
              }}
              sx={{
                backgroundColor: "#CC7A00",
                "&:hover": { backgroundColor: "#b56700" },
                color: "white",
              }}
            >
              Att writeup
            </Button>
          </Box>
        )}

        {variableFees.length > 0 && (
          <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>

            <Button
              variant="contained"
              color="secondary"
              onClick={handleOpenVariableFeesDialog}
              sx={{ backgroundColor: "#6a1b9a", color: "white" }}
            >
              Pay Variable
            </Button>

          </Box>
        )}
        <Box sx={{ mb: 3, ml: 2, display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => {
              fetchPaidVariableFees()
              setPaidVariableDialogOpen(true)
            }}
            sx={{ borderColor: "#6a1b9a", color: "#6a1b9a" }}
          >
            Paid Variable
          </Button>
        </Box>

      </Paper>

      {/* Fee Installments */}
      <Paper sx={{ p: 4, mb: 3, borderRadius: 3, boxShadow: 4 }}>
        <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
          Fee Installments
        </Typography>
        <Grid container spacing={2}>
          {sortedFees.map((fee) => {
            const baseTotal =
              Number(fee.tution_fees) +
              Number(fee.exam_fees) +
              Number(fee.hostel_fees) +
              Number(fee.admission_fees) +
              Number(fee.prospectus_fees) -
              Number(fee.Scholarship || 0)

            const isFirstUnpaidWithVariables = firstDueInstallment && fee.id === firstDueInstallment.id
            const variableTotal =
              isFirstUnpaidWithVariables && Array.isArray(variableFees)
                ? variableFees.reduce((sum, vf) => sum + Number(vf.amount), 0)
                : 0

            const total = baseTotal
            const feeStatus = transactionStatus[fee.id]
            const hasTransactions = feeStatus?.transactions?.length > 0
            const isPaid = hasTransactions || (fee.Paid && fee.Paid !== "0" && fee.Paid !== "")

            let paymentStatus = "unpaid"
            let currentBalance = 0

            if (feeStatus && (hasTransactions || isPaid)) {
              paymentStatus = feeStatus.status
              currentBalance = feeStatus.currentBalance || 0
            }

            // Enhanced logic: Check if this installment can be paid
            const hasVariableFees = isFirstUnpaidWithVariables && variableFees.length > 0
            const isPartiallyPaid = paymentStatus === "partially_paid"
            const canPay =
              (nextPayableInstallment && fee.id === nextPayableInstallment.id) || hasVariableFees || isPartiallyPaid

            const isExpanded = expandedCard === fee.id

            return (
              <Grid item xs={12} sm={6} md={3} key={fee.id}>
                <Card
                  sx={{
                    backgroundColor: "#fefefe",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    border: `2px solid ${paymentStatus === "fully_paid"
                        ? "green"
                        : paymentStatus === "partially_paid"
                          ? "orange"
                          : canPay
                            ? "#F69320"
                            : "#e0e0e0"
                      }`,
                    borderRadius: 2,
                    opacity: canPay || paymentStatus !== "unpaid" ? 1 : 0.6,
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 2 }}>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <PaymentsIcon color="primary" />
                      <Typography
                        fontWeight={600}
                        color={
                          paymentStatus === "fully_paid"
                            ? "green"
                            : paymentStatus === "partially_paid"
                              ? "orange"
                              : canPay
                                ? "#F69320"
                                : "#9e9e9e"
                        }
                      >
                        Installment {fee.installment} – ₹{total}{" "}
                        {paymentStatus === "fully_paid"
                          ? "(Paid)"
                          : paymentStatus === "partially_paid"
                            ? "(Partially Paid)"
                            : canPay
                              ? "(Due)"
                              : "(Pending)"}
                      </Typography>
                    </Box>

                    <Button
                      size="small"
                      onClick={() => handleCardExpand(fee.id)}
                      endIcon={isExpanded ? <ExpandLess /> : <ExpandMoreIcon />}
                      sx={{ mb: 1, p: 0.5 }}
                    >
                      <Typography variant="body2">{isExpanded ? "Hide Details" : "View Details"}</Typography>
                    </Button>

                    <Collapse in={isExpanded}>
                      <Box sx={{ mt: 1 }}>
                        {fee.tution_fees != 0 && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Tuition:</strong> ₹{Number(fee.tution_fees) - Number(fee.Scholarship || 0)}
                            {fee.Scholarship > 0 && (
                              <span style={{ color: "green" }}> (₹{fee.Scholarship} scholarship applied)</span>
                            )}
                          </Typography>
                        )}
                        {fee.exam_fees != 0 && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Exam:</strong> ₹{fee.exam_fees}
                          </Typography>
                        )}
                        {fee.hostel_fees != 0 && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Hostel:</strong> ₹{fee.hostel_fees}
                          </Typography>
                        )}
                        {fee.admission_fees != 0 && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Admission:</strong> ₹{fee.admission_fees}
                          </Typography>
                        )}
                        {fee.prospectus_fees != 0 && (
                          <Typography variant="body2" sx={{ mb: 0.5 }}>
                            <strong>Prospectus:</strong> ₹{fee.prospectus_fees}
                          </Typography>
                        )}

                        {/* Variable Fees */}

                        <Box display="flex" alignItems="center" gap={1} mt={1}>
                          <ScheduleIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            <strong>Due Date:</strong> {formatDate(fee.due_date)}
                          </Typography>
                        </Box>
                      </Box>
                    </Collapse>
                  </CardContent>

                  {user && (user.role === "Accounts" || user.role === "Admin" || user.role === "Front Desk") && (
                    <Box p={2} pt={0}>
                      {/* Show transaction receipts if paid or partially paid */}
                      {paymentStatus !== "unpaid" && transactionStatus[fee.id]?.transactions?.length > 0 && (
                        <>
                          {[...transactionStatus[fee.id].transactions].reverse().map((transaction, index) => {
                            const totalReceipts = transactionStatus[fee.id].transactions.length
                            const receiptNumber = totalReceipts - index
                            return (
                              <Button
                                key={index}
                                variant="outlined"
                                fullWidth
                                size="small"
                                sx={{
                                  color: transaction.balance_amount > 0 ? "orange" : "green",
                                  borderColor: transaction.balance_amount > 0 ? "orange" : "green",
                                  mb: index < totalReceipts - 1 ? 1 : 0,
                                }}
                                onClick={() => {
                                  setTransactionData({
                                    ...transaction,
                                    receiptIndex: receiptNumber,
                                    totalReceipts: totalReceipts,
                                  })
                                  setTransactionDialogOpen(true)
                                }}
                              >
                                Receipt {receiptNumber} {transaction.balance_amount > 0 ? "(Partial)" : "(Full)"}
                              </Button>
                            )
                          })}
                        </>
                      )}

                      {/* Pay Button - Enhanced logic for variable fees and partial payments */}
                      {canPay && (
                        <Button
                          variant="contained"
                          fullWidth
                          sx={{
                            color: "white",
                            backgroundColor: "#F69320",
                            mt: paymentStatus !== "unpaid" ? 1 : 0,
                          }}
                          onClick={() => {
                            if (paymentStatus === "partially_paid" && currentBalance > 0) {
                              setSelectedFee({
                                ...fee,
                                balance_amount: currentBalance,
                              })
                            } else {
                              setSelectedFee(fee)
                            }
                            setDialogOpen(true)
                          }}
                        >
                          {paymentStatus === "partially_paid" && currentBalance > 0
                            ? `Pay Balance (₹${currentBalance})`
                            : hasVariableFees
                              ? `Pay with Variables (₹${total})`
                              : "Pay Now"}
                        </Button>
                      )}

                      {/* Disabled Pay Button for Future Installments */}
                      {!canPay && paymentStatus === "unpaid" && (
                        <Button variant="outlined" fullWidth disabled sx={{ mt: 1 }}>
                          Pay Previous First
                        </Button>
                      )}

                      {/* Always show Edit button for Admin */}
                      {user && user.role === "Admin" && (
                        <Button variant="outlined" fullWidth sx={{ mt: 1 }} onClick={() => handleEditClick(fee)}>
                          Edit Structure
                        </Button>
                      )}
                    </Box>
                  )}
                </Card>
              </Grid>
            )
          })}
        </Grid>
      </Paper>

      {/* Transaction Dialog */}
      {transactionData && (
        <TransactionDialog
          student={studentData}
          open={transactionDialogOpen}
          transactionData={transactionData}
          onClose={() => {
            setTransactionDialogOpen(false)
            setTransactionData(null)
          }}
        />
      )}

      {/* Payment Dialog */}
      {selectedFee && (
        <PaymentDialog
          open={dialogOpen}
          feeData={selectedFee}

          firstDueInstallment={firstDueInstallment}
          onClose={(shouldRefresh) => {
            setDialogOpen(false)
            setSelectedFee(null)
            if (shouldRefresh) fetchStudentAndFees()
          }}
          student={studentData}
        />
      )}
      <VariableFeesDialog
        open={variableFeesDialogOpen}
        onClose={(shouldRefresh) => {
          setVariableFeesDialogOpen(false)
          if (shouldRefresh) fetchStudentAndFees()
        }}
        student={studentData}
        variableFees={variableFees}
      />
      <Dialog
        open={paidVariableDialogOpen}
        onClose={() => setPaidVariableDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>
            Paid Variable Fees
          </Typography>

          {paidVariableFees.length === 0 ? (
            <Typography variant="body1" sx={{ textAlign: 'center', my: 3 }}>
              No paid variable fees found.
            </Typography>
          ) : (
            <Box>
              {paidVariableFees.map((fee, index) => (
                <Paper key={index} sx={{ p: 2, mb: 2, borderLeft: '4px solid #6a1b9a' }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography><strong>Amount:</strong> ₹{fee.total_amount}</Typography>
                      <Typography><strong>Payment Date:</strong> {formatDate(fee.payment_date)}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography><strong>Payment Mode:</strong> {fee.mode}</Typography>
                      {fee.mode_id && <Typography><strong>Transaction ID:</strong> {fee.mode_id}</Typography>}
                    </Grid>
                    <Grid item xs={12}>
                      <Typography><strong>Particulars:</strong> {fee.particulars}</Typography>
                    </Grid>
                    {fee.Remark && (
                      <Grid item xs={12}>
                        <Typography><strong>Remark:</strong> {fee.Remark}</Typography>
                      </Grid>
                    )}
                  </Grid>
                </Paper>
              ))}
            </Box>
          )}

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              onClick={() => setPaidVariableDialogOpen(false)}
              variant="contained"
              color="primary"
            >
              Close
            </Button>
          </Box>
        </Box>
      </Dialog>
      {/* Edit Dialog */}
      {editDialogOpen && (
        <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Edit Fee Structure
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Tuition Fees"
                  value={editFormData?.tution_fees || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, tution_fees: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Exam Fees"
                  value={editFormData?.exam_fees || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, exam_fees: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Hostel Fees"
                  value={editFormData?.hostel_fees || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, hostel_fees: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Admission Fees"
                  value={editFormData?.admission_fees || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, admission_fees: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Prospectus Fees"
                  value={editFormData?.prospectus_fees || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, prospectus_fees: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Scholarship"
                  value={editFormData?.Scholarship || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, Scholarship: e.target.value })}
                  type="number"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Due Date"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={editFormData?.due_date || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, due_date: e.target.value })}
                />
              </Grid>
            </Grid>
            <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <Button onClick={() => setEditDialogOpen(false)} variant="outlined">
                Cancel
              </Button>
              <Button onClick={handleEditSubmit} variant="contained" color="primary" disabled={loading}>
                {loading ? <CircularProgress size={24} /> : "Save Changes"}
              </Button>
            </Box>
          </Box>
        </Dialog>

      )}

      {/* Att Writeup Dialog (HR only) */}
      <Dialog
        open={attWriteupDialogOpen}
        onClose={() => setAttWriteupDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={700} color="#CC7A00" gutterBottom>
            Att Writeup - {studentData?.CandidateName} ({studentId})
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
            {attWriteupLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <>
                <TextField
                  label="Particular"
                  required
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  value={attParticular}
                  onChange={(e) => setAttParticular(e.target.value)}
                  placeholder="Enter attendance writeup / particular..."
                />
                <TextField
                  select
                  label="Hold"
                  size="small"
                  fullWidth
                  value={attHold}
                  onChange={(e) => setAttHold(e.target.value)}
                >
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </TextField>
              </>
            )}
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 1 }}>
              <Button onClick={() => setAttWriteupDialogOpen(false)} variant="outlined">
                Close
              </Button>
              <Button
                variant="contained"
                onClick={handleSaveAttWriteup}
                disabled={attWriteupLoading || attWriteupSaving || !attParticular.trim()}
                sx={{ backgroundColor: "#CC7A00", "&:hover": { backgroundColor: "#b56700" } }}
              >
                {attWriteupSaving ? <CircularProgress size={20} color="inherit" /> : "Submit"}
              </Button>
            </Box>
          </Box>
        </Box>
      </Dialog>
    </Box>
  )
}

export default StudentFeesTransaction
