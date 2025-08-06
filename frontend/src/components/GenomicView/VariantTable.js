import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  TablePagination,
  TableSortLabel,
  Chip,
  Tooltip,
  Box
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { ClinicalSignificanceChip } from './ClinicalSignificanceChip';

const VariantTable = ({ variants }) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('gene');

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const stableSort = (array, comparator) => {
    const stabilizedThis = array.map((el, index) => [el, index]);
    stabilizedThis.sort((a, b) => {
      const order = comparator(a[0], b[0]);
      if (order !== 0) return order;
      return a[1] - b[1];
    });
    return stabilizedThis.map((el) => el[0]);
  };

  const getComparator = (order, orderBy) => {
    return order === 'desc'
      ? (a, b) => descendingComparator(a, b, orderBy)
      : (a, b) => -descendingComparator(a, b, orderBy);
  };

  const descendingComparator = (a, b, orderBy) => {
    if (b[orderBy] < a[orderBy]) {
      return -1;
    }
    if (b[orderBy] > a[orderBy]) {
      return 1;
    }
    return 0;
  };

  const sortedVariants = stableSort(
    variants,
    getComparator(order, orderBy)
  ).slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const columns = [
    { id: 'gene', label: 'Gene', sortable: true },
    { id: 'proteinChange', label: 'Protein Change', sortable: true },
    { id: 'variantType', label: 'Type', sortable: true },
    { id: 'alleleFrequency', label: 'AF', sortable: true },
    { id: 'depth', label: 'Depth', sortable: true },
    { id: 'clinicalSignificance', label: 'Clinical Significance', sortable: true },
    { id: 'therapeuticImplications', label: 'Therapeutic Implications', sortable: false }
  ];

  return (
    <Paper elevation={3} sx={{ mb: 4 }}>
      <Typography variant="h6" sx={{ p: 2 }}>
        Variant Findings
      </Typography>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  sortDirection={orderBy === column.id ? order : false}
                >
                  {column.sortable ? (
                    <TableSortLabel
                      active={orderBy === column.id}
                      direction={orderBy === column.id ? order : 'asc'}
                      onClick={() => handleRequestSort(column.id)}
                    >
                      {column.label}
                      {orderBy === column.id ? (
                        <Box component="span" sx={visuallyHidden}>
                          {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                        </Box>
                      ) : null}
                    </TableSortLabel>
                  ) : (
                    column.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedVariants.map((variant, index) => (
              <TableRow hover key={index}>
                <TableCell>{variant.gene}</TableCell>
                <TableCell>
                  {variant.proteinChange || 'N/A'}
                </TableCell>
                <TableCell>{variant.variantType}</TableCell>
                <TableCell>
                  {variant.alleleFrequency
                    ? (variant.alleleFrequency * 100).toFixed(2) + '%'
                    : 'N/A'}
                </TableCell>
                <TableCell>{variant.depth || 'N/A'}</TableCell>
                <TableCell>
                  <ClinicalSignificanceChip significance={variant.clinicalSignificance} />
                </TableCell>
                <TableCell>
                  {variant.therapeuticImplications?.length > 0 ? (
                    <Tooltip
                      title={
                        <ul style={{ paddingLeft: '20px', margin: 0 }}>
                          {variant.therapeuticImplications.map((imp, i) => (
                            <li key={i}>{imp}</li>
                          ))}
                        </ul>
                      }
                    >
                      <Chip
                        label={`${variant.therapeuticImplications.length} implication(s)`}
                        color="info"
                        size="small"
                      />
                    </Tooltip>
                  ) : (
                    'N/A'
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={variants.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      />
    </Paper>
  );
};

export default VariantTable;