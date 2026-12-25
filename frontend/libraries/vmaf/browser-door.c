/* LockInLah: small door into Netflix's libvmaf 3.0.0 for the browser. BSD-2-Clause-Patent, same as libvmaf. */
#include <stdlib.h>
#include <string.h>
#include "libvmaf/libvmaf.h"
#include "libvmaf/model.h"
#include "read_json_model.h"
extern const char vm_json[]; extern const int vm_json_len;
#define OUT(n) __attribute__((export_name(n)))
static VmafContext *ctx; static VmafModel *model; static unsigned W,H,count; static unsigned char *buf[2];
OUT("buffer") unsigned char *vm_buffer(int i){return buf[i];}
OUT("end") void vm_end(void){ if(model)vmaf_model_destroy(model); if(ctx)vmaf_close(ctx); model=0; ctx=0; free(buf[0]); free(buf[1]); buf[0]=buf[1]=0; }
OUT("begin") int vm_begin(unsigned w,unsigned h){
  vm_end(); W=w; H=h; count=0;
  VmafConfiguration c={.log_level=VMAF_LOG_LEVEL_NONE,.n_threads=0,.n_subsample=1,.cpumask=0};
  VmafModelConfig m={.name="vmaf"};
  if(vmaf_init(&ctx,c))return -1;
  if(vmaf_read_json_model_from_buffer(&model,&m,vm_json,vm_json_len))return -2;
  if(vmaf_use_features_from_model(ctx,model))return -3;
  buf[0]=malloc(w*h); buf[1]=malloc(w*h); return buf[0]&&buf[1]?0:-4; }
/* both brightness planes are in the two buffers, w bytes a row */
OUT("frame") int vm_frame(void){
  VmafPicture p[2];
  for(int i=0;i<2;i++){ if(vmaf_picture_alloc(&p[i],VMAF_PIX_FMT_YUV400P,8,W,H))return -1;
    for(unsigned y=0;y<H;y++)memcpy((char*)p[i].data[0]+y*p[i].stride[0],buf[i]+y*W,W); }
  return vmaf_read_pictures(ctx,&p[0],&p[1],count++); }
OUT("finish") int vm_finish(void){ return vmaf_read_pictures(ctx,0,0,0); }
OUT("score") double vm_score(unsigned i){ double s=-1; if(vmaf_score_at_index(ctx,model,&s,i))return -1; return s; }
OUT("mean") double vm_mean(void){ double s=-1; if(!count||vmaf_score_pooled(ctx,model,VMAF_POOL_METHOD_MEAN,&s,0,count-1))return -1; return s; }
