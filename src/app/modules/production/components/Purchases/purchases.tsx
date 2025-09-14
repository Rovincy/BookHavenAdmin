import React, { useState, useEffect } from 'react';
import { Button, Collapse, Form, Input, Modal, Space, Table, message, Select } from 'antd';
import axios from 'axios';
import { KTCardBody, KTSVG } from '../../../../../_metronic/helpers';
import { useQueryClient } from 'react-query';
import {
  Api_Endpoint,
  getPurchaseOveriew,
} from '../../../../services/ApiCalls';
import { useAuth } from '../../../auth';
// import './styles.css';

const { Option } = Select;

// Define the interface for KPI data
interface PurchaseData {
  id: string;
  clientName: string;
  email: string;
  phone: number;
  item: string;
  quantity: any;
  price: any;
  total: any;
  status: string;
}

const Purchases: React.FC = () => {
  const [groupedKpis, setGroupedKpis] = useState<Record<string, PurchaseData[]>>({});
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const auditTrailUrl = `${Api_Endpoint}/auditTrail`;

  // Fetch KPI monitoring data
  useEffect(() => {
    const fetchPurchaseData = async () => {
      setLoading(true);
      try {
        const response = await getPurchaseOveriew();
        const groupedData = groupKpiByDepartment(response.data as PurchaseData[] || []);
        setGroupedKpis(groupedData);
      } catch (error) {
        console.error('Error fetching KPI monitoring data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPurchaseData();
  }, []);

  // Function to group KPIs by department
  const groupKpiByDepartment = (kpis: PurchaseData[]) => {
    return kpis.reduce((groups, kpi) => {
      const department = kpi.status;
      if (!groups[department]) {
        groups[department] = [];
      }
      groups[department].push({
        ...kpi,
      });
      return groups;
    }, {} as Record<string, PurchaseData[]>);
  };

  // Function to handle status change
  const handleemailOrCommentChange = async (id: string,element:any, value: string) => {
    await updatePurchaseInServer(id, element, value);
    updateRecord(id, element, value);
  };
  // Function to handle status change
  const handleStatusChange = async (id: string, value: string) => {
    await updatePurchaseInServer(id, 'Status', value);
    updateRecord(id, 'status', value);
  };


  // Function to update KPI locally
  const updateRecord = (id: string, key: keyof PurchaseData, value: string) => {
    const updatedKpis = { ...groupedKpis };
    const department = findDepartment(id);
    if (department) {
      updatedKpis[department] = updatedKpis[department].map(kpi =>
        kpi.id === id ? { ...kpi, [key]: value } : kpi
      );
      setGroupedKpis(updatedKpis);
    }
  };

  // Function to update KPI on the server
  const updatePurchaseInServer = async (id: string, type: string, value: string) => {
    try {
      const url = `${Api_Endpoint}/PurchaseOverview`;
      const data = { id, status: value };
      const response = await axios.put(url, data);
      if (response.status === 200) {
        message.success(`${type} updated successfully`);
        await axios.post(auditTrailUrl, {
          userId: currentUser?.id,
          action: `User updated Kpi ${type} for record with id: ${id} to ${value}`,
        });
      }
    } catch (error) {
      console.error(`Error updating KPI ${type}:`, error);
    }
  };

  // Function to delete KPI entry
  // const deleteKpiEntry = async (id: string) => {
  //   Modal.confirm({
  //     okText: 'Ok',
  //     okType: 'primary',
  //     title: 'Are you sure, you want to delete this entry?',
  //     onOk: async () => {
  //       try {
  //         await deleteKpiEntryapi(id);
  //         const updatedKpis = { ...groupedKpis };
  //         for (const key in updatedKpis) {
  //           updatedKpis[key] = updatedKpis[key].filter(kpi => kpi.id !== id);
  //         }
  //         setGroupedKpis(updatedKpis);
  //         queryClient.invalidateQueries('kpiMonitoring');
  //         message.success('Entry deleted successfully!');
  //         await axios.post(auditTrailUrl, {
  //           userId: currentUser?.id,
  //           action: `User deleted Kpi Entry`,
  //         });
  //       } catch (error) {
  //         console.error('Error deleting KPI entry:', error);
  //       }
  //     },
  //   });
  // };

  // Function to find department of a specific id
  const findDepartment = (id: string): string | undefined => {
    return Object.keys(groupedKpis).find(department =>
      groupedKpis[department].some(kpi => kpi.id === id)
    );
  };

  // Columns definition with dropdowns and editable fields
  const columns: any = [
    {
      title: 'Client Name',
      dataIndex: 'clientName',
      sorter: (a: PurchaseData, b: PurchaseData) => a.clientName.localeCompare(b.clientName),
    },
    {
      title: 'email',
      dataIndex: 'email',
      render: (text: string, record: PurchaseData) => (
        <EditableField text={text} onSave={value => 
          // updateRecord(record.id, 'email', value)
          handleemailOrCommentChange(record.id, 'email', value)
        } />
      ),
      sorter: (a: PurchaseData, b: PurchaseData) => a.email.localeCompare(b.email),
    },
    {
      title: 'Phone Number',
      dataIndex: 'phone',
      sorter: (a: PurchaseData, b: PurchaseData) => a.phone - b.phone,
    },
    {
      title: 'Item',
      dataIndex: 'item',
      sorter: (a: PurchaseData, b: PurchaseData) => a.item.localeCompare(b.item),
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      sorter: (a: PurchaseData, b: PurchaseData) => a.quantity - b.quantity,
    },
    {
      title: 'Price (GHS)',
      dataIndex: 'price',
      sorter: (a: PurchaseData, b: PurchaseData) => a.price - b.price,
    },
    {
      title: 'Total (GHS)',
      dataIndex: 'total',
      sorter: (a: PurchaseData, b: PurchaseData) => a.total - b.total,
    },
    {
      title: 'Action',
      dataIndex: 'action',
      render: (status: string, record: PurchaseData) => (
        <Select value={status} style={{ width: 120 }} onChange={(value) => handleStatusChange(record.id, value)}>
          <Option value="Pending" style={{ color: 'green', fontWeight: 'bold' }}>Pending</Option>
          <Option value="Delivered" style={{ color: 'yellow', fontWeight: 'bold' }}>Delivered</Option>
          <Option value="Denied" style={{ color: 'red', fontWeight: 'bold' }}>Denied</Option>
        </Select>
      ),
    },
  ];

  const { Panel } = Collapse;

// Render rows grouped by department with collapsible panels
const renderRows = () => {
  return (
    <Collapse>
      {Object.entries(groupedKpis).map(([department, kpis]) => (
        <Panel header={department} key={department}>
          <Table
            columns={columns}
            dataSource={kpis}
            pagination={false}
            rowKey="id"
            bordered
          />
        </Panel>
      ))}
    </Collapse>
  );
};

  return (
    <KTCardBody className="kpi-monitoring-card">
      {/* <h2>KPI Monitoring</h2> */}
      {renderRows()}
    </KTCardBody>
  );
};

export {Purchases};

interface EditableFieldProps {
  text: string;
  onSave: (value: string) => void;
}

const EditableField: React.FC<EditableFieldProps> = ({ text, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(text);

  const save = () => {
    setEditing(false);
    onSave(value);
  };

  return editing ? (
    <Input
      value={value}
      onChange={e => setValue(e.target.value)}
      onPressEnter={save}
      onBlur={save}
    />
  ) : (
    <div onClick={() => setEditing(true)}>{text || 'Click to edit'}</div>
  );
};













// import {Button, Form, Input, InputNumber, Modal, Space, Table, message} from 'antd'
// import {useEffect, useState} from 'react'
// import axios from 'axios'
// import {KTCardBody, KTSVG} from '../../../../../_metronic/helpers'
// import {BASE_URL} from '../../urls'
// import {Link, useParams} from 'react-router-dom'
// // import { employeedata } from '../../../../../data/DummyData'
// import {useMutation, useQuery, useQueryClient} from 'react-query'
// import {
//   Api_Endpoint,
//   addServiceApi,
//   // deletePurchaseOverviewApi,
//   deleteUserApi,
//   getPurchaseOveriew,
// } from '../../../../services/ApiCalls'
// import Checkbox from 'antd/es/checkbox/Checkbox'
// import TextArea from 'antd/es/input/TextArea'

// const Purchases = () => {
//   const [gridData, setGridData] = useState<any>([])
//   const [loading, setLoading] = useState(false)
//   const [searchText, setSearchText] = useState('')
//   let [filteredData] = useState([])
//   const [submitLoading, setSubmitLoading] = useState(false)
//   const [form] = Form.useForm()
//   const [img, setImg] = useState()
//   const [isModalOpen, setIsModalOpen] = useState(false)
//   const {data: purchaseOverviewData, isLoading: purchaseOverviewLoading} = useQuery('purchaseOverview', getPurchaseOveriew)
//   const {mutate: addCategoryData} = useMutation((values: any) => addServiceApi(values))
//   // const {mutate: deletePurchaseOverviewData} = useMutation((id: any) =>
//   // deletePurchaseOverviewApi(id)
//   // )
//   const [openNoteModal, setopenNoteModal] = useState(false)
//   const parms: any = useParams()
//   const queryClient = useQueryClient()
//   const [categoryForm] = Form.useForm()
//   // const showModal = () => {
//   //   setopenNoteModal(true)
//   // }

//   // const deletePurchaseOverview = (id: any) => {
//   //   console.log("id: ",id)
//   //   Modal.confirm({
//   //     okText: 'Ok',
//   //     okType: 'primary',
//   //     title: 'Are you sure, you want to delete this PurchaseOverview?',
//   //     onOk: () => {
//   //       deletePurchaseOverviewData(id, {
//   //         onSuccess: () => {
//   //           message.info('PurchaseOverview deleted successfully!')
//   //           queryClient.invalidateQueries('purchaseOverview')
//   //         },
//   //       })
//   //     },
//   //   })
//   // }
//   // const cancelNoteModal = () => {
//   //   setopenNoteModal(false)
//   // }
//   const handleCancel = () => {
//     form.resetFields()
//     setIsModalOpen(false)
//   }
//   const submitServiceCategory = (values: any) => {
//     Modal.confirm({
//       okText: 'Ok',
//       okType: 'primary',
//       title: 'Are you sure, you want to add this service?',
//       onOk: () => {
//         addCategoryData(values, {
//           onSuccess: () => {
//             message.info('Category added successfully!')
//             queryClient.invalidateQueries('users')
//             setopenNoteModal(false)
//             categoryForm.resetFields()
//           },
//         })
//       },
//     })
//   }
//   const deleteData = async (element: any) => {
//     try {
//       const response = await axios.delete(`${BASE_URL}/RoomsType`)
//       // update the local state so that react can refecth and re-render the table with the new data
//       const newData = gridData.filter((item: any) => item.id !== element.id)
//       setGridData(newData)
//       return response.status
//     } catch (e) {
//       return e
//     }
//   }

//   function handleDelete(element: any) {
//     deleteData(element)
//   }
//   const columns: any = [
//     {
//       title: 'Client Name',
//       dataIndex: 'clientName',
//       sorter: (a: any, b: any) => {
//         if (a.clientName > b.clientName) {
//           return 1
//         }
//         if (b.clientName > a.clientName) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Email',
//       dataIndex: 'email',
//       sorter: (a: any, b: any) => {
//         if (a.email > b.email) {
//           return 1
//         }
//         if (b.email > a.email) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Phone Number',
//       dataIndex: 'phone',
//       sorter: (a: any, b: any) => {
//         if (a.phone > b.phone) {
//           return 1
//         }
//         if (b.phone > a.phone) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Item',
//       dataIndex: 'item',
//       sorter: (a: any, b: any) => {
//         if (a.item > b.item) {
//           return 1
//         }
//         if (b.item > a.item) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Quantity',
//       dataIndex: 'quantity',
//       sorter: (a: any, b: any) => {
//         if (a.quantity > b.quantity) {
//           return 1
//         }
//         if (b.quantity > a.quantity) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Price (GHS)',
//       dataIndex: 'price',
//       sorter: (a: any, b: any) => {
//         if (a.price > b.price) {
//           return 1
//         }
//         if (b.price > a.price) {
//           return -1
//         }
//         return 0
//       },
//     },
//     {
//       title: 'Total (GHS)',
//       dataIndex: 'total',
//       sorter: (a: any, b: any) => {
//         if (a.total > b.total) {
//           return 1
//         }
//         if (b.total > a.total) {
//           return -1
//         }
//         return 0
//       },
//     },

//     {
//       title: 'Action',
//       fixed: 'right',
//       width: 20,
//       render: (_: any, record: any) => (
//         <Space size='middle'>
//           {/* <a
//             href='#'
//             className='btn btn-light-danger btn-sm'
//             onClick={() => deletePurchaseOverview(record.id)}
//           >
//             Delete
//           </a> */}
//         </Space>
//       ),
//     },
//   ]

//   // const sortedEmployees = gridData.sort((a:any, b:any) => a?.departmentId.localeCompare(b?.departmentId));
//   // const females = sortedEmployees.filter((employee:any) => employee.gender === 'female');

//   const globalSearch = () => {
//     // @ts-ignore
//     filteredData = dataWithIndex.filter((value) => {
//       return (
//         value.name.toLowerCase().includes(searchText.toLowerCase()) ||
//         value.email.toLowerCase().includes(searchText.toLowerCase()) ||
//         value.price.toLowerCase().includes(searchText.toLowerCase())
//       )
//     })
//     setGridData(filteredData)
//   }

//   return (
//     // <div
//     //   style={{
//     //     backgroundColor: 'white',
//     //     padding: '20px',
//     //     borderRadius: '5px',
//     //     boxShadow: '2px 2px 15px rgba(0,0,0,0.08)',
//     //   }}
//     // >
//     <div
//       style={{
//         width: '100%',
//         backgroundColor: 'white',
//         padding: '20px',
//         borderRadius: '5px',
//         boxShadow: '2px 2px 15px rgba(0,0,0,0.08)',
//       }}
//     >
//       <KTCardBody className='py-4 '>
//         <div className='table-responsive'>
//           <div className='d-flex justify-content-between'>
//             {/* <Space style={{marginBottom: 16}}>
//               <Input placeholder='Enter Search Text' type='text' allowClear value={searchText} />
//               <Button type='primary' onClick={globalSearch}>
//                 Search
//               </Button>
//             </Space> */}
//             <Space style={{marginBottom: 16}}>
//             {/* <Link to='/purchaseOverviewForm'>
//                 <button type='button' className='btn btn-primary me-3'>
//                   <KTSVG path='/media/icons/duotune/arrows/arr075.svg' className='svg-icon-2' />
//                   Add
//                 </button>
//               </Link> */}

//               {/* <button type='button' className='btn btn-light-primary me-3'>
//                 <KTSVG path='/media/icons/duotune/arrows/arr078.svg' className='svg-icon-2' />
//                 Export
//               </button> */}
//             </Space>
//           </div>
//           <Table
//             columns={columns}
//             dataSource={purchaseOverviewData?.data}
//             loading={purchaseOverviewLoading}
//             className='table-responsive'
//           />
//         </div>
//         {/* <Modal
//           open={openNoteModal}
//           okText='Ok'
//           title='Add Service Category'
//           closable={true}
//           onCancel={cancelNoteModal}
//           footer={null}
//         >
//           <Form onFinish={submitServiceCategory} form={categoryForm}>
//             <Form.Item
//               name={'name'}
//               label='Service'
//               rules={[{required: true, message: 'Please enter service name'}]}
//               hasFeedback
//               style={{width: '100%'}}
//               labelCol={{span: 5}}
//             >
//               <Input type='text' style={{width: '100%'}} />
//             </Form.Item>
//             <Form.Item
//               label='email'
//               rules={[{required: true, message: 'Please enter email'}]}
//               name={'email'}
//               hasFeedback
//               style={{width: '100%'}}
//               labelCol={{span: 5}}
//             >
//               <TextArea rows={4} style={{width: '100%'}} />
//             </Form.Item>
//             <Form.Item wrapperCol={{offset: 2, span: 18}}>
//               <Button type='primary' key='submit' htmlType='submit'>
//                 Submit
//               </Button>
//             </Form.Item>
//           </Form>
//         </Modal> */}
//       </KTCardBody>
//     </div>
//   )
// }

// export {Purchases}
