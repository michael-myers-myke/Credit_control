
import { useState } from 'react'

export const usePagination = (
  data = [],
  pageSize = 10
) => {

  const [currentPage, setCurrentPage] = useState(1)

  const totalItems = data.length

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / pageSize)
  )

  const page = Math.min(currentPage, totalPages)

  const startIndex = (page - 1) * pageSize

  const endIndex = startIndex + pageSize

  const paginatedData = data.slice(
    startIndex,
    endIndex
  )

  const goToPage = newPage => {

    setCurrentPage(
      Math.max(1, Math.min(newPage, totalPages))
    )

  }

  const resetPage = () => setCurrentPage(1)

  return {
    currentPage: page,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
    resetPage
  }

}
